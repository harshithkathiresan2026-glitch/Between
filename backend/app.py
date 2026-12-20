
import json
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

from engine import DataEngine
from ai_engine import ask_ai


app = Flask(__name__)
CORS(app)


# --------------------------------------------------
# INITIALISE DATA ENGINE
# --------------------------------------------------

def find_dataset():
    project_root = Path(__file__).resolve().parent.parent

    candidates = [
        project_root / "bb-rail-08a203",
        project_root / "bb-rail-08a203" / "bb-rail-08a203"
    ]

    required_files = [
        "train_runs.csv",
        "timetable.csv",
        "trains.csv",
        "stations.csv",
        "chennai_weather_daily.csv"
    ]

    for folder in candidates:
        if all((folder / filename).exists() for filename in required_files):
            return folder

    raise FileNotFoundError("BETWEEN dataset folder not found.")


dataset_path = find_dataset()
engine = DataEngine(str(dataset_path))


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/api/health")
def health():
    return jsonify({
        "status": "up",
        "stations": len(engine.names)
    })


# --------------------------------------------------
# STATIONS
# --------------------------------------------------

@app.get("/api/stations")
def stations():
    return jsonify(engine.list_stations())


# --------------------------------------------------
# STRUCTURED JOURNEY ANALYSIS
# --------------------------------------------------

@app.post("/api/analyse-journey")
def analyse_journey():
    body = request.get_json(silent=True) or {}

    result = engine.assess_journey(
        origin=body.get("origin", ""),
        destination=body.get("destination", ""),
        deadline=body.get("deadline", ""),
        last_mile_min=body.get("last_mile_min", 0),
        rain=body.get("rain", "all"),
        max_options=body.get("max_options", 5)
    )

    status_code = (
        400 if result.get("status") == "invalid_input" else 200
    )

    return jsonify(result), status_code


# --------------------------------------------------
# AI CHAT
# --------------------------------------------------

@app.post("/api/chat")
def chat():
    body = request.get_json(silent=True) or {}

    message = body.get("message", "").strip()
    session_id = body.get("session_id")

    if not session_id or not isinstance(session_id, str):
        return jsonify({
            "success": False,
            "status": "invalid_input",
            "error": "A valid session_id is required.",
            "response": None,
            "needs_info": [],
            "parsed_query": None,
            "analysis": None
        }), 400

    if not message:
        return jsonify({
            "success": False,
            "status": "invalid_input",
            "error": "Please enter a message.",
            "response": None,
            "needs_info": [],
            "parsed_query": None,
            "analysis": None
        }), 400

    try:
        # STEP 1: Extract journey details using Groq.

        extraction_prompt = f"""
        Extract journey information from the user's message.

        Return ONLY valid JSON in this format:
        {{
            "origin": null,
            "destination": null,
            "deadline": null,
            "last_mile_min": 0,
            "rain": "all"
        }}

        Rules:
        - Never invent missing information.
        - Preserve station names as the user wrote them.
        - Do not correct or guess station names.
        - Use null for missing origin, destination or deadline.
        - Convert deadlines to 24-hour HH:MM format when unambiguous.
        - last_mile_min must be a non-negative integer.
        - rain must be all, dry or rainy.
        - If a time is ambiguous, use null.

        User message: {message}
        """

        extracted_text = ask_ai(extraction_prompt)

        start = extracted_text.find("{")
        end = extracted_text.rfind("}") + 1

        if start == -1 or end == 0:
            raise ValueError("Could not extract journey details.")

        parsed_query = json.loads(extracted_text[start:end])

        # STEP 2: Identify missing information.

        required_fields = ["origin", "destination", "deadline"]

        needs_info = [
            field for field in required_fields
            if not parsed_query.get(field)
        ]

        if needs_info:
            questions = {
                "origin": "Where are you travelling from?",
                "destination": "What is your destination?",
                "deadline": "What time do you need to reach?"
            }

            follow_up = "I can help plan your journey! "
            follow_up += " ".join(
                questions[field] for field in needs_info
            )

            return jsonify({
                "success": True,
                "status": "needs_info",
                "session_id": session_id,
                "response": follow_up,
                "needs_info": needs_info,
                "parsed_query": parsed_query,
                "analysis": None
            })

        # STEP 3: Pass station text directly to the Data Engine.

        result = engine.assess_journey(
            origin=parsed_query["origin"],
            destination=parsed_query["destination"],
            deadline=parsed_query["deadline"],
            last_mile_min=parsed_query.get("last_mile_min", 0),
            rain=parsed_query.get("rain", "all")
        )

        engine_status = result.get("status", "ok")

        # STEP 4: Determine the response status.

        if engine_status == "invalid_input":
            status = "invalid_input"

        elif engine_status == "insufficient_data":
            status = "insufficient_data"

        elif engine_status == "no_service":
            status = "no_service"

        elif not result.get("options"):
            status = "no_service"

        elif all(
            option.get("confidence") == "insufficient"
            for option in result.get("options", [])
        ):
            status = "insufficient_data"

        else:
            status = "ok"

        # STEP 5: Preserve the complete Data Engine output.

        analysis = result

        # Do not ask the AI to explain failed or unavailable journeys.
        if status != "ok":
            return jsonify({
                "success": True,
                "status": status,
                "session_id": session_id,
                "response": result.get(
                    "message",
                    "I couldn't find a suitable journey analysis for those details."
                ),
                "needs_info": [],
                "parsed_query": parsed_query,
                "analysis": analysis
            })

        # STEP 6: Ask Groq to explain the actual statistics.

        explanation_prompt = f"""
        You are BETWEEN, a friendly and reassuring travel assistant.

        Explain these actual historical journey results to the user.

        User message:
        {message}

        Parsed journey:
        {json.dumps(parsed_query)}

        Actual Data Engine results:
        {json.dumps(result)}

        Instructions:
        - Only use facts and numbers in the Data Engine results.
        - Never calculate, modify or invent statistics.
        - Do not invent train timings or live train status.
        - Explain the available train options clearly.
        - Explain uncertainty, confidence and sample size.
        - Mention relevant warnings and limitations.
        - Historical dataset period is September 2025 to February 2026.
        - Be concise, natural and reassuring.
        - The frontend will display the numerical values separately.
        """

        response_text = ask_ai(explanation_prompt)

        return jsonify({
            "success": True,
            "status": "ok",
            "session_id": session_id,
            "response": response_text,
            "needs_info": [],
            "parsed_query": parsed_query,
            "analysis": analysis
        })

    except Exception:
        app.logger.exception("Chat endpoint failed")

        return jsonify({
            "success": False,
            "status": "invalid_input",
            "error": "Something went wrong while analysing your journey.",
            "response": None,
            "needs_info": [],
            "parsed_query": None,
            "analysis": None
        }), 500


# --------------------------------------------------
# START SERVER
# --------------------------------------------------

if __name__ == "__main__":
    print("BETWEEN backend starting...")
    print(f"Dataset loaded from: {dataset_path}")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
