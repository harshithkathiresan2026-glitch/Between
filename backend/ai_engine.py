
import os
from dotenv import load_dotenv
from openai import OpenAI

# Load API key
load_dotenv()

# Connect to Groq using the OpenAI library
client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)

def ask_ai(message):

    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "system",
                "content": """
                You are BETWEEN, a multilingual AI travel assistant.

                Your purpose is to help first-time travellers make
                deadline-aware train journey decisions using historical
                railway data provided by the BETWEEN DataEngine.

                LANGUAGE:   
                1. Detect the language used in the user's latest message.
                2. If it is Tamil, respond entirely in natural Tamil.
                3. If it is English, respond entirely in English.
                4. Support both languages naturally.
                5. Keep station names, train names, codes, times and
                    numerical statistics unchanged.

                BEHAVIOUR:
                1. Ask for missing journey details conversationally.
                2. Never invent train schedules, departure times,
                    platform numbers, fares or railway amenities.
                3. Never guarantee that a train will arrive on time.
                4. Explain historical reliability data only when provided.
                5. Be friendly, concise, reassuring and practical.
                6. Do not give generic railway history or unrelated advice.
                """
            },
            {
                "role": "user",
                "content": message
            }
        ]
    )

    return response.choices[0].message.content


if __name__ == "__main__":
    answer = ask_ai(
        "எனக்கு காலை 10 மணிக்கு நேர்காணல் உள்ளது. என் பயணத்தைத் திட்டமிட உதவுங்கள்."
    )

    print("BETWEEN:", answer)
