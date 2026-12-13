
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI, APIStatusError
from pydantic import BaseModel, ConfigDict


# ==========================================
# 1. LOAD ENVIRONMENT
# ==========================================

ENV_FILE = Path(__file__).resolve().parent / ".env"

load_dotenv(ENV_FILE, override=True)

API_KEY = os.getenv("NVIDIA_API_KEY", "").strip()
BASE_URL = os.getenv("BASE_URL", "").strip()
MODEL = os.getenv("MODEL", "").strip()


# ==========================================
# 2. DEFINE PYDANTIC SCHEMA
# ==========================================

class ConnectionResult(BaseModel):

    model_config = ConfigDict(extra="forbid")

    ok: bool


# ==========================================
# 3. VALIDATE CONFIGURATION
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
# 4. CREATE NVIDIA CLIENT
# ==========================================

def create_client():

    return OpenAI(
        api_key=API_KEY,
        base_url=BASE_URL,
        timeout=60.0,
        max_retries=0
    )


# ==========================================
# 5. TEST STRUCTURED OUTPUT
# ==========================================

def test_structured_output(client):

    print("\nTesting Structured Output...")

    response = client.beta.chat.completions.parse(

        model=MODEL,

        messages=[
            {
                "role": "system",
                "content": (
                    "You are a helpful assistant. "
                    "Return a valid structured response."
                )
            },
            {
                "role": "user",
                "content": (
                    "Return ok as true because "
                    "the structured output test is running."
                )
            }
        ],

        response_format=ConnectionResult,

        max_tokens=512,

        temperature=0.2,

        extra_body={
            "chat_template_kwargs": {
                "enable_thinking": False
            }
        }
    )

    # ======================================
    # 6. VALIDATE RESPONSE
    # ======================================

    if not response.choices:
        raise RuntimeError("No response choices returned.")

    message = response.choices[0].message

    if message.refusal:
        raise RuntimeError("The model refused the request.")

    result = message.parsed

    if result is None:
        raise RuntimeError(
            "No validated Pydantic response returned."
        )

    if result.ok is not True:
        raise ValueError(
            "The model returned an unexpected value."
        )

    # ======================================
    # 7. DISPLAY RESULT
    # ======================================

    print("\n" + "=" * 50)
    print("STRUCTURED OUTPUT SUCCESSFUL!")
    print("=" * 50)

    print("\nValidated Pydantic object:")
    print(result.model_dump_json(indent=4))

    print("\nModel:", response.model)

    if response.usage:
        print("Total tokens:", response.usage.total_tokens)

    return result


# ==========================================
# 8. MAIN
# ==========================================

def main():

    try:

        validate_configuration()

        client = create_client()

        test_structured_output(client)

    except APIStatusError as error:

        print("\nNVIDIA API ERROR")
        print("HTTP Status:", error.status_code)
        print("Details:", error.body)
        print("Request ID:", error.request_id)

        sys.exit(1)

    except Exception as error:

        print("\nSTRUCTURED OUTPUT TEST FAILED")
        print("Error:", type(error).__name__)
        print("Details:", str(error))

        sys.exit(1)


# ==========================================
# 9. EXECUTION
# ==========================================

if __name__ == "__main__":
    main()
