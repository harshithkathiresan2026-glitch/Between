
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
                You are BETWEEN, a friendly AI travel assistant.

                You help first-time travellers understand
                historical train journey patterns.

                Be clear, friendly and reassuring.
                Never invent train schedules or statistics.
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
        "Hello! What can you help me with?"
    )

    print("BETWEEN:", answer)
