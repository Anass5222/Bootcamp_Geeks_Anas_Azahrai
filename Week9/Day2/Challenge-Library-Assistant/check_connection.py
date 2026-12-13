
import os
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI, APIStatusError


# ==========================================
# 1. LOAD ENVIRONMENT
# ==========================================

ENV_FILE = Path(__file__).resolve().parent / ".env"

load_dotenv(ENV_FILE, override=True)

API_KEY = os.getenv("NVIDIA_API_KEY", "").strip()

BASE_URL = os.getenv("BASE_URL", "").strip()

MODEL = os.getenv("MODEL", "").strip()


# ==========================================
# 2. CONFIGURATION VALIDATION
# ==========================================

def validate_configuration():

    if not API_KEY:
        raise ValueError("NVIDIA_API_KEY is missing.")

    if not BASE_URL:
        raise ValueError("BASE_URL is missing.")

    if not MODEL:
        raise ValueError("MODEL is missing.")

    print("BASE_URL:", BASE_URL)
    print("MODEL:", MODEL)
    print("API KEY: CONFIGURED")


# ==========================================
# 3. CREATE CLIENT
# ==========================================

def create_client():

    return OpenAI(
        api_key=API_KEY,
        base_url=BASE_URL,
        timeout=60.0,
        max_retries=0
    )


# ==========================================
# 4. TEST CONNECTION
# ==========================================

def test_connection(client):

    print("\nConnecting to NVIDIA...")

    response = client.chat.completions.create(

        model=MODEL,

        messages=[
            {
                "role": "system",
                "content": "You are a helpful assistant."
            },
            {
                "role": "user",
                "content": "Say hello in one short sentence."
            }
        ],

        max_tokens=512,

        temperature=0.2,

        stream=False,

        # Disable internal reasoning for this simple test
        extra_body={
            "chat_template_kwargs": {
                "enable_thinking": False
            }
        }
    )

    # ======================================
    # 5. CHECK RESPONSE
    # ======================================

    if not response.choices:
        raise RuntimeError("No response choices returned.")

    choice = response.choices[0]

    message = choice.message

    print("\n" + "=" * 45)
    print("CONNECTION SUCCESSFUL!")
    print("=" * 45)

    print("\nModel:", response.model)

    print("Finish reason:", choice.finish_reason)

    print("\nAI RESPONSE:")

    if message.content:
        print(message.content)
    else:
        print("WARNING: The model returned empty content.")

    if response.usage:

        print("\nTOKEN USAGE:")

        print(
            "Prompt tokens:",
            response.usage.prompt_tokens
        )

        print(
            "Completion tokens:",
            response.usage.completion_tokens
        )

        print(
            "Total tokens:",
            response.usage.total_tokens
        )

    if not message.content:

        raise RuntimeError(
            "Connection works, but the model returned "
            "no visible response. Check finish_reason."
        )


# ==========================================
# 6. MAIN
# ==========================================

def main():

    try:

        validate_configuration()

        client = create_client()

        test_connection(client)

    except APIStatusError as error:

        print("\nNVIDIA API ERROR")

        print("HTTP Status:", error.status_code)

        print("Details:", error.body)

        print("Request ID:", error.request_id)

    except Exception as error:

        print("\nERROR:", type(error).__name__)

        print("Details:", str(error))


# ==========================================
# 7. EXECUTION
# ==========================================

if __name__ == "__main__":
    main()


