# BETWEEN

**Don't plan around the train. Plan around where you need to be.**

BETWEEN is an AI-powered, deadline-first journey assistant for first-time travellers, especially people who feel anxious about travelling alone, navigating unfamiliar train journeys, or reaching important destinations on time.

Most railway apps start with "where do you want to go?". A nervous first-timer thinks differently: *I have an interview at 10 AM. How do I make sure I don't mess this up?* BETWEEN works backwards from the deadline and uses six months of real Chennai railway history to show how much arrival uncertainty to expect.

> **Important:** BETWEEN is a historical decision-support prototype. It does **not** use live train status and must not be used to plan a real journey. The dataset's own README says the same.

---

## How it works

1. The traveller says where they are going and what time they must be there, plus how long it takes to get from the destination station to the venue.
2. The **Data Intelligence Engine** finds the trains that serve the route and arrive before the deadline, and works out each train's *buffer*:
   `buffer = deadline − last-mile time − scheduled arrival`
3. For each train it looks at every past run with a reported arrival delay and calculates:
   - **median delay** and **90th-percentile delay**
   - **within-buffer rate**: the share of past runs that arrived within the buffer
   - **sample size** and a **confidence** level
   - a **dry-day vs rainy-day** comparison
4. The AI assistant explains these numbers in plain, reassuring language. It may only use numbers returned by the engine.

### Example (real data)

Tambaram → Chengalpattu, deadline 19:30, 20 minutes from the station to the venue:

| Train | Buffer | Past runs | Within buffer (dry) | Within buffer (rainy) |
|---|---|---|---|---|
| 66055 (suburban MEMU) | 12 min | 170 | 84% | 67% |
| 12633 (Kanyakumari Express) | 52 min | 181 | 100% | 100% |

The tight-buffer train is late enough to miss the deadline about 1 time in 3 on rainy days. The train with a larger buffer has never missed in 181 runs. Rain is an *association* in this data, not proof of cause.

---

## Repository layout

```
Between/
├── backend/
│   ├── data_prep.py        # load, de-duplicate and join the dataset
│   ├── engine.py           # statistics + assess_journey() (Data Intelligence Engine)
│   ├── ai_engine.py        # LLM assistant (Groq via the OpenAI client)
│   ├── app.py              # Flask API
│   ├── voice_engine.py     # voice (in progress)
│   ├── requirements.txt
│   └── data/               # NOT in git: put the dataset here (see below)
├── src/                    # React + Vite frontend
├── public/
├── index.html
├── package.json
├── vite.config.js
├── LICENSE
└── README.md
```

---

## Dataset

Real stop-by-stop running records for Chennai long-distance and suburban trains, **1 Sep 2025 to 28 Feb 2026** (including the north-east monsoon), with timetables and daily Chennai rainfall. Place the unzipped folder at `backend/data/bb-rail-08a203/`. It is git-ignored because `train_runs.csv` is ~29 MB.

| File | Contents |
|---|---|
| `train_runs.csv` | 819,889 rows: one per train, per day, per stop (delay in minutes) |
| `timetable.csv` | 7,739 scheduled stops |
| `trains.csv` | 354 trains (220 long-distance, 134 suburban EMU) |
| `stations.csv` | 755 stations with codes, names, zones, coordinates |
| `chennai_weather_daily.csv` | 181 days of rainfall, temperature and wind |

**Sources:** running records from the Kaggle dataset `yadavsaurabh5517/indian-railways-dataset` (GPL-3.0); station names and zones from `rxydenxd/indian-railways-delay-dataset` (MIT); rainfall from Open-Meteo historical weather (CC BY 4.0).

### Data-quality decisions in the engine

- `(train_no, seq)` is **not** unique in the timetable. The engine joins on `(train_no, seq, station_code)`.
- About 12,000 duplicate run records are removed, keeping the reported one. No two reported delays disagreed.
- A blank delay means **no live report**, not "on time". Only reported stops are counted (about 88% of long-distance and 53% of suburban stops are reported).
- "Rainy" means more than 2.5 mm of rain that day (68 of 181 days). Rain is one Chennai-wide daily total.
- Extreme outliers (up to 1,469 minutes) are kept. Median and p90 are robust to them.

---

## Running it

### Backend (Python 3.10+)

```powershell
cd backend
pip install -r requirements.txt
python app.py "data\bb-rail-08a203"
```

The server takes ~15 seconds to load the data and then listens on `http://127.0.0.1:5000`. The AI assistant needs a `GROQ_API_KEY` in a local `.env` file (never commit it).

Test the engine on its own, with an independent hand-check against the raw CSV:

```powershell
python engine.py "data\bb-rail-08a203"
```

### Frontend (Node 18+)

```powershell
npm install
npm run dev
```

---

## API

### `POST /api/analyse-journey`

```json
{
  "origin": "Tambaram",
  "destination": "Chengalpattu",
  "deadline": "19:30",
  "last_mile_min": 20,
  "rain": "all",
  "max_options": 10
}
```

- `origin`, `destination`: station name or code
- `deadline`: 24-hour `"HH:MM"`
- `last_mile_min`: optional, default 0
- `rain`: `"all"` (default), `"dry"` or `"rainy"`

Response fields: `status` (`ok`, `insufficient_data`, `no_service`, `invalid_input`), `options[]` (train, scheduled times, `buffer_min`, `sample_size`, `median_delay`, `p90_delay`, `within_buffer_rate` from 0 to 1, `confidence`, `rain_comparison`, `warnings`), `trains_without_data`, `data_period`, `limitations`, `message`.

Rules the engine follows:

| Past runs | Confidence | Behaviour |
|---|---|---|
| 20 or more | `ok` | full statistics |
| 5 to 19 | `low` | statistics with a warning |
| under 5 | `insufficient` | statistics withheld (`null`) |

Each side of the rain comparison needs at least 10 runs, otherwise it is `null`. Invalid input returns HTTP 400 with station-name suggestions; "no train" and "not enough data" return HTTP 200 with a `status`.

### Other endpoints

- `GET /api/stations`: station codes and names
- `GET /api/health`: liveness check
- `POST /api/chat`: natural-language interface (planned)

---

## Limitations

- **Historical only.** Data covers Sep 2025 to Feb 2026. It cannot predict strikes, track work, cancellations or a specific future date.
- **Only reported stops count.** Missing reports may not be random, so results can be biased toward better-reported trains and days.
- **Coverage is uneven.** Many suburban trains have no reported arrivals at a given station. For example, Tambaram → Chennai Central has no direct train in the data.
- **Rain is coarse.** One daily total for Chennai, not the weather at the station or hour.
- **Same-day assumption.** The buffer assumes the train arrives on the same day as the deadline, so overnight trains arriving after midnight can be wrong.
- **Suburban frequency is not modelled yet.** For frequent suburban services, the gap to the next train matters as much as one train's delay.

---

## Roadmap

- Chat endpoint that extracts origin, destination, deadline and last-mile time, calls the engine, and explains only the returned numbers
- Frontend connected to the API
- Voice input via the browser Web Speech API
- Suburban headway logic ("if you miss this train, the next one is in X minutes")
- Handling for overnight arrivals

---

## License

Code: MIT (see `LICENSE`). The dataset has its own licenses, listed above.
