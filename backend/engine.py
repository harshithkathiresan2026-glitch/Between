"""BETWEEN data engine, step 2: statistics + assess_journey().

Usage (Flask side):
    from engine import DataEngine
    eng = DataEngine(r"C:\\path\\to\\bb-rail-08a203")   # build ONCE at startup (takes ~5-10 s)
    result = eng.assess_journey("TBM", "MS", "10:00", last_mile_min=20, rain="all")

Needs data_prep.py in the same folder. Every public method returns plain
JSON-serialisable dicts and never raises for bad user input.
"""
import difflib
import json
import math
import re
import numpy as np
import pandas as pd
from data_prep import load_tables, build_delay_table

MIN_RUNS_OK = 20          # >= this many past runs  -> confidence "ok"
MIN_RUNS_ANY = 5          # below this              -> stats withheld ("insufficient")
MIN_RUNS_SPLIT = 10       # each side of the rain split needs this many runs
TARGET_CONFIDENCE = 0.95  # 'safe' = at least 95% of past runs arrived within the buffer
RAIN_SIGNIFICANCE = 0.05  # p-value below this -> rain effect called 'likely'
LIMITATIONS = [
    "Historical data only (Sep 2025 to Feb 2026), not live train status.",
    "Only stops with a live report are counted; blank delays are NOT treated as on time.",
    "Rain is one Chennai-wide daily total, not the weather at the station or hour.",
    "Assumes the train arrives on the same day as the deadline.",
]

# ---------- small pure helpers (easy to test) ----------
def to_minutes(hhmm):
    """'08:15' -> 495. Returns None if the text is not a valid HH:MM time."""
    try:
        h, m = str(hhmm).strip().split(":")[:2]
        h, m = int(h), int(m)
        return h * 60 + m if 0 <= h < 24 and 0 <= m < 60 else None
    except (ValueError, AttributeError):
        return None

def _num(x, nd=1):
    """numpy/NaN -> plain float or None, so json.dumps always works."""
    return None if x is None or pd.isna(x) else round(float(x), nd)

def summarise(delays, buffer_min):
    """Core statistics for one set of arrival delays (minutes, negative = early).
    Returns n, median, p90 and the share of runs with delay <= buffer."""
    d = pd.Series(delays).dropna()
    n = int(len(d))
    if n == 0:
        return {"sample_size": 0, "median_delay": None, "p90_delay": None,
                "p95_delay": None, "within_buffer_rate": None}
    return {"sample_size": n,
            "median_delay": _num(d.median()),
            "p90_delay": _num(d.quantile(0.9)),
            "p95_delay": _num(d.quantile(0.95)),
            "within_buffer_rate": _num((d <= buffer_min).mean(), 3)}

def confidence_for(n, min_runs=MIN_RUNS_OK):
    return "ok" if n >= min_runs else ("low" if n >= MIN_RUNS_ANY else "insufficient")

def fisher_exact_p(hits_a, n_a, hits_b, n_b):
    """Two-sided Fisher exact test p-value for two groups' success counts.
    Exact (no normal approximation), so it stays valid for small samples.
    Returns 1.0 when there is nothing to compare."""
    total, k = n_a + n_b, hits_a + hits_b
    if n_a == 0 or n_b == 0:
        return 1.0
    denom = math.comb(total, k)
    def prob(x):
        return math.comb(n_a, x) * math.comb(n_b, k - x) / denom
    observed = prob(hits_a)
    lo, hi = max(0, k - n_b), min(n_a, k)
    p = sum(prob(x) for x in range(lo, hi + 1) if prob(x) <= observed * (1 + 1e-9))
    return min(1.0, p)

def _hits(delays, buffer_min):
    d = pd.Series(delays).dropna()
    return int((d <= buffer_min).sum()), int(len(d))

# ---------- the engine ----------

def _names_list(stations, joiner=", "):
    return joiner.join(f"{x['name']} ({x['code']})" for x in stations)


class DataEngine:
    def __init__(self, data_dir, rain_threshold_mm=2.5):
        tables = load_tables(data_dir)
        self.tt = tables["timetable"]
        self.trains = tables["trains"].set_index("train_no")
        st = tables["stations"]
        self.names = st.set_index("station_code").station_name.fillna("").to_dict()
        self.period = (tables["chennai_weather_daily"].date.min(),
                       tables["chennai_weather_daily"].date.max())
        df = build_delay_table(tables, rain_threshold_mm)
        # one reported arrival delay per (date, train, station)
        arr = df[df.delay_arrival_min.notna()]
        self.arrivals = arr.drop_duplicates(["date", "train_no", "station_code"])

    # ---- station lookup ----
    def list_stations(self):
        return [{"code": c, "name": n} for c, n in sorted(self.names.items())]

    def resolve_station(self, text):
        """Turn what a person typed into a station code.

        Order: exact code ('TBM'), exact name ('Tambaram', any case), then a
        word match ('Egmore' -> 'Chennai Egmore'). If a word match hits several
        stations, a single Chennai station wins (this app is Chennai-only);
        otherwise the person is asked to pick. Returns (code, None) or
        (None, error_dict with a readable message and suggestions).
        """
        t = " ".join(str(text).split())
        if not t:
            return None, {"message": "Please tell me which station.", "suggestions": []}
        if t.upper() in self.names:
            return t.upper(), None
        low = t.lower()

        def as_suggestions(codes):
            return [{"code": c, "name": self.names[c]} for c in codes]

        exact = [c for c, n in self.names.items() if n and n.lower() == low]
        if len(exact) == 1:
            return exact[0], None
        if len(exact) > 1:
            return None, {"message": f"'{t}' matches several stations: "
                                     + _names_list(as_suggestions(exact)) + ".",
                          "suggestions": as_suggestions(exact)}

        # word match: every typed word must start a word in the station name
        words = re.findall(r"[a-z0-9]+", low)
        word_hits = []
        for c, n in self.names.items():
            if not n:
                continue
            name_words = re.findall(r"[a-z0-9]+", n.lower())
            if words and all(any(nw.startswith(w) for nw in name_words) for w in words):
                word_hits.append(c)
        if len(word_hits) == 1:
            return word_hits[0], None
        if len(word_hits) > 1:
            chennai = [c for c in word_hits if self.names[c].lower().startswith("chennai")]
            if len(chennai) == 1:
                return chennai[0], None
            pool = chennai if len(chennai) > 1 else word_hits
            sug = as_suggestions(sorted(pool, key=lambda c: self.names[c])[:5])
            return None, {"message": f"'{t}' matches several stations: "
                                     + _names_list(sug) + ". Which one do you mean?",
                          "suggestions": sug}

        lower_names = {n.lower(): c for c, n in self.names.items() if n}
        close = difflib.get_close_matches(low, lower_names.keys(), n=3, cutoff=0.6)
        sug = as_suggestions([lower_names[c] for c in close])
        msg = f"Unknown station '{t}'."
        if sug:
            msg += " Did you mean " + _names_list(sug, joiner=" or ") + "?"
        return None, {"message": msg, "suggestions": sug}

    # ---- one train at one stop ----
    def get_train_stats(self, train_no, station, buffer_min, rain="all", min_runs=MIN_RUNS_OK):
        rows = self.arrivals[(self.arrivals.train_no == train_no) &
                             (self.arrivals.station_code == station)]
        return self._option_stats(rows, buffer_min, rain, min_runs)

    def _option_stats(self, rows, buffer_min, rain, min_runs):
        use = rows if rain == "all" else rows[rows.rain_flag == rain]
        s = summarise(use.delay_arrival_min, buffer_min)
        s["confidence"] = confidence_for(s["sample_size"], min_runs)
        warnings = []
        if s["confidence"] == "insufficient":
            s.update(median_delay=None, p90_delay=None, p95_delay=None, within_buffer_rate=None)
            s["recommended_buffer_min"] = None
            s["buffer_covers_target"] = None
            warnings.append(f"Only {s['sample_size']} past runs: not enough to give statistics.")
        else:
            # arrive at least this many minutes early to be ~95% sure (from past runs)
            s["recommended_buffer_min"] = max(0, math.ceil(s["p95_delay"]))
            hits, n = _hits(use.delay_arrival_min, buffer_min)
            s["buffer_covers_target"] = (hits / n) >= TARGET_CONFIDENCE
            if s["confidence"] == "low":
                warnings.append(f"Based on only {s['sample_size']} past runs: treat as rough.")
        split = {}
        for side in ("dry", "rainy"):
            sub = summarise(rows[rows.rain_flag == side].delay_arrival_min, buffer_min)
            ok = sub["sample_size"] >= MIN_RUNS_SPLIT
            split[side] = ({k: sub[k] for k in ("sample_size", "within_buffer_rate", "p90_delay")}
                           if ok else None)
        s["rain_comparison"] = split
        s["rain_effect"] = None
        if split["dry"] is None or split["rainy"] is None:
            warnings.append("Not enough dry or rainy runs to compare rain effect.")
        else:
            h_dry, n_dry = _hits(rows[rows.rain_flag == "dry"].delay_arrival_min, buffer_min)
            h_rain, n_rain = _hits(rows[rows.rain_flag == "rainy"].delay_arrival_min, buffer_min)
            diff = h_dry / n_dry - h_rain / n_rain
            p_value = fisher_exact_p(h_dry, n_dry, h_rain, n_rain)
            s["rain_effect"] = {
                "difference_pct_points": round(diff * 100, 1),   # dry minus rainy
                "direction": ("no_difference" if abs(diff) < 0.005 else
                              "worse_when_rainy" if diff > 0 else "better_when_rainy"),
                "p_value": round(p_value, 4),
                "significance": "likely" if p_value < RAIN_SIGNIFICANCE else "not_detected",
            }
        s["warnings"] = warnings
        return s

    # ---- the main function ----
    def assess_journey(self, origin, destination, deadline, last_mile_min=0, rain="all",
                       min_runs=MIN_RUNS_OK, max_wait_min=180, max_options=5):
        query = {"origin": origin, "destination": destination, "deadline": deadline,
                 "last_mile_min": last_mile_min, "rain": rain}
        def fail(status, message, **extra):
            return {"status": status, "query": query, "options": [],
                    "limitations": LIMITATIONS, "message": message, **extra}

        if rain not in ("all", "dry", "rainy"):
            return fail("invalid_input", "rain must be 'all', 'dry' or 'rainy'.")
        dl = to_minutes(deadline)
        if dl is None:
            return fail("invalid_input", "deadline must be HH:MM (24-hour).")
        try:
            last_mile = int(last_mile_min)
            if last_mile < 0: raise ValueError
        except (TypeError, ValueError):
            return fail("invalid_input", "last_mile_min must be a non-negative whole number.")
        o, err = self.resolve_station(origin)
        if err: return fail("invalid_input", err["message"], suggestions=err["suggestions"])
        d, err = self.resolve_station(destination)
        if err: return fail("invalid_input", err["message"], suggestions=err["suggestions"])
        if o == d:
            return fail("invalid_input", "Origin and destination are the same station.")

        # trains that call at origin and later at destination (first origin row, next dest row)
        a = self.tt[self.tt.station_code == o][["train_no", "seq", "sch_departure"]]
        a = a.sort_values("seq").drop_duplicates("train_no").rename(columns={"seq": "so"})
        b = self.tt[self.tt.station_code == d][["train_no", "seq", "sch_arrival"]].rename(columns={"seq": "sd"})
        r = a.merge(b, on="train_no")
        r = r[r.sd > r.so].sort_values("sd").drop_duplicates("train_no")

        if r.empty:
            return fail("no_service", "No direct train between these two stations in the dataset.")
        options = []
        for row in r.itertuples():
            arr_min = to_minutes(row.sch_arrival)
            if arr_min is None:
                continue
            buffer_min = dl - last_mile - arr_min
            if buffer_min < 0 or buffer_min > max_wait_min:
                continue                      # arrives too late, or uselessly early
            rows = self.arrivals[(self.arrivals.train_no == row.train_no) &
                                 (self.arrivals.station_code == d)]
            opt = {"train_no": int(row.train_no),
                   "train_name": str(self.trains.loc[row.train_no, "train_name"]),
                   "kind": str(self.trains.loc[row.train_no, "kind"]),
                   "scheduled_departure": row.sch_departure,
                   "scheduled_arrival": row.sch_arrival,
                   "buffer_min": int(buffer_min)}
            opt.update(self._option_stats(rows, buffer_min, rain, min_runs))
            options.append(opt)

        if not options:
            return fail("no_service", "No train between these stations arrives early enough "
                        "before your deadline (within the allowed window).")
        rank = {"ok": 0, "low": 1, "insufficient": 2}
        options.sort(key=lambda x: (rank[x["confidence"]],
                                    -(x["within_buffer_rate"] if x["within_buffer_rate"] is not None else -1),
                                    -x["sample_size"]))
        no_data = sum(1 for x in options if x["sample_size"] == 0)
        options = [x for x in options if x["sample_size"] > 0][:max_options]
        if not options:
            return fail("insufficient_data",
                        "Trains serve this route, but none has any reported arrival data.",
                        trains_without_data=no_data)
        status = "insufficient_data" if all(x["confidence"] == "insufficient" for x in options) else "ok"
        solid = [x for x in options if x["confidence"] == "ok"]
        covering = [x for x in solid if x["buffer_covers_target"]]
        recommendation = {
            "target_confidence": TARGET_CONFIDENCE,
            "safest_train_no": solid[0]["train_no"] if solid else None,
            "latest_safe_train_no": (min(covering, key=lambda x: x["buffer_min"])["train_no"]
                                     if covering else None),
        }
        if not solid:
            recommendation["note"] = "No train on this route has enough past runs for a firm recommendation."
        elif not covering:
            recommendation["note"] = ("No train with enough data reached the "
                                      f"{int(TARGET_CONFIDENCE * 100)}% mark for this deadline; consider an earlier train.")
        return {"status": status, "query": query, "options": options, "recommendation": recommendation,
                "trains_without_data": no_data,
                "data_period": {"from": self.period[0], "to": self.period[1]},
                "limitations": LIMITATIONS,
                "message": "" if status == "ok" else "Too few past runs to give reliable statistics."}

# ---------- self-test on real records ----------
if __name__ == "__main__":
    import sys
    eng = DataEngine(sys.argv[1])
    res = eng.assess_journey("Tambaram", "Chennai Egmore", "08:30", last_mile_min=15)
    print(json.dumps(res, indent=2)[:2500])
    # independent hand-check of the first option using plain pandas on the raw CSV
    if res["options"]:
        o = res["options"][0]
        raw = pd.read_csv(f"{sys.argv[1]}/train_runs.csv")
        x = raw[(raw.train_no == o["train_no"]) & (raw.station_code == "MS") & raw.delay_arrival_min.notna()]
        x = x.drop_duplicates(["date", "train_no", "station_code"])
        print("\nHAND CHECK train", o["train_no"], "n:", len(x), "engine n:", o["sample_size"])
        print("median", x.delay_arrival_min.median(), "vs", o["median_delay"])
        print("p90", x.delay_arrival_min.quantile(.9), "vs", o["p90_delay"])
        print("within", round((x.delay_arrival_min <= o["buffer_min"]).mean(), 3), "vs", o["within_buffer_rate"])