
import os
import json

from pathlib import Path
from dotenv import load_dotenv
from anthropic import Anthropic

from extraction import (
    extract_support_request,
    build_analysis
)


# Load .env
load_dotenv(Path(__file__).with_name(".env"))

API_KEY = os.getenv("ANTHROPIC_API_KEY")
MODEL = os.getenv("ANTHROPIC_MODEL")

if not API_KEY:
    raise RuntimeError("ANTHROPIC_API_KEY is missing.")

if not MODEL:
    raise RuntimeError("ANTHROPIC_MODEL is missing.")


# Anthropic client
client = Anthropic(api_key=API_KEY)


def main():

    print("\n====================================")
    print("   AI CUSTOMER SUPPORT ANALYZER")
    print("====================================")

    print("Write your customer message.")
    print("Type 'exit' to stop.\n")

    while True:

        try:
            message = input("Customer > ").strip()

            if message.lower() in ["exit", "quit"]:
                print("Goodbye!")
                break

            if not message:
                print("Please enter a message.")
                continue

            extraction = extract_support_request(
                client=client,
                model=MODEL,
                message=message
            )

            result = build_analysis(extraction)

            print("\nAI ANALYSIS:")

            print(json.dumps(
                result,
                indent=4,
                ensure_ascii=False
            ))

            print("\n------------------------------------")

        except KeyboardInterrupt:
            print("\nProgram stopped.")
            break

        except Exception as error:
            print("\nERROR:", type(error).__name__)
            print("Details:", str(error))
            print("------------------------------------")


if __name__ == "__main__":
    main()

