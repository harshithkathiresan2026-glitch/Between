"""Step 1 of the BETWEEN data engine: load + clean + join. No statistics here."""
from pathlib import Path
import pandas as pd

RAIN_THRESHOLD_MM = 2.5   # provisional: >2.5 mm/day = "rainy" (68 of 181 days)
KEY3 = ["train_no", "seq", "station_code"]   # (train_no, seq) alone is NOT unique

def load_tables(data_dir):
    d = Path(data_dir)
    return {n: pd.read_csv(d / f"{n}.csv") for n in
            ["train_runs", "timetable", "trains", "stations", "chennai_weather_daily"]}

def clean_runs(runs):
    """Drop duplicate records. For the same (date, train, seq, station) keep a
    row with reported=True first, then one with a non-blank delay. Checked: no
    group has two different reported delays, so this loses no information."""
    key = ["date"] + KEY3
    return (runs.sort_values(["reported", "delay_arrival_min"],
                             ascending=[False, True], na_position="last")
                .drop_duplicates(key))

def build_delay_table(tables, rain_threshold=RAIN_THRESHOLD_MM):
    """One row per (date, train, stop) with schedule, kind, rain and delay.
    delay_arrival_min is NaN where nothing was reported (NOT 'on time')."""
    runs = clean_runs(tables["train_runs"])
    tt = tables["timetable"][KEY3 + ["sch_arrival", "sch_departure"]]
    tr = tables["trains"][["train_no", "train_name", "kind"]]
    wx = tables["chennai_weather_daily"][["date", "rain_mm"]]
    df = (runs.merge(tt, on=KEY3, how="left", validate="m:1")
              .merge(tr, on="train_no", how="left", validate="m:1")
              .merge(wx, on="date", how="left", validate="m:1"))
    df["rain_flag"] = (df.rain_mm > rain_threshold).map({True: "rainy", False: "dry"})
    return df

if __name__ == "__main__":
    import sys
    t = load_tables(sys.argv[1])
    df = build_delay_table(t)
    print(len(df), "rows;", df.delay_arrival_min.notna().sum(), "with a reported arrival delay")
    print(df.rain_flag.value_counts().to_dict())