import os
import json
import re

from dotenv import load_dotenv
from openai import OpenAI

from schemas import LibraryResponse

from tools import (
    find_book,
    check_availability
)


# ==========================================
# 1. CONFIGURATION
# ==========================================

load_dotenv()


def create_client():

    api_key = os.getenv("NVIDIA_API_KEY")

    base_url = os.getenv("BASE_URL")

    model = os.getenv("MODEL")

    if (
        not api_key
        or api_key == "PASTE_YOUR_NVIDIA_KEY_HERE"
    ):

        raise RuntimeError("NVIDIA_API_KEY is missing.")

    if not base_url or not model:

        raise RuntimeError("BASE_URL or MODEL is missing.")

    client = OpenAI(

        base_url=base_url,

        api_key=api_key,

        timeout=60.0,

        max_retries=0
    )

    return client, model


# ==========================================
# 2. SYSTEM PROMPT
# ==========================================

SYSTEM_PROMPT = """

You are a helpful library assistant.

Your job is to help students find books
and check their availability.

You have access to two tools:

1. find_book(title)
2. check_availability(book_id)

Rules:

- Always use find_book first.
- If the book is not found, do not call
  check_availability.
- If the book is found, use its exact book_id
  to call check_availability.
- Never invent book information.
- Never invent available copies.
- Use only observed tool results.

The Python application executes the tools.
You only request their execution.

"""


# ==========================================
# 3. TOOL A: FIND BOOK DEFINITION
# ==========================================

find_book_tool = {

    "type": "function",

    "function": {

        "name": "find_book",

        "description": "Find a library book using its title.",

        "parameters": {

            "type": "object",

            "properties": {

                "title": {

                    "type": "string"

                }

            },

            "required": ["title"],

            "additionalProperties": False
        }
    }
}


# ==========================================
# 4. TOOL B: CHECK AVAILABILITY DEFINITION
# ==========================================

check_availability_tool = {

    "type": "function",

    "function": {

        "name": "check_availability",

        "description": (
            "Check the availability of a book "
            "using its book ID."
        ),

        "parameters": {

            "type": "object",

            "properties": {

                "book_id": {

                    "type": "string"

                }

            },

            "required": ["book_id"],

            "additionalProperties": False
        }
    }
}


# ==========================================
# 5. REQUEST TOOL CALL
# ==========================================

def request_tool_call(
    client,
    model,
    messages,
    tool_definition,
    expected_function
):

    response = client.chat.completions.create(

        model=model,

        messages=messages,

        tools=[tool_definition],

        tool_choice={

            "type": "function",

            "function": {

                "name": expected_function

            }
        },

        max_tokens=1024,

        stream=False
    )

    if not response.choices:

        raise RuntimeError("No model response.")

    message = response.choices[0].message

    if message.refusal:

        raise RuntimeError("The model refused the request.")

    tool_calls = message.tool_calls or []

    if len(tool_calls) != 1:

        raise RuntimeError(
            "Expected exactly one tool call."
        )

    tool_call = tool_calls[0]

    if tool_call.type != "function":

        raise RuntimeError("Unexpected tool call type.")

    if tool_call.function.name != expected_function:

        raise RuntimeError("Unexpected function requested.")

    try:

        arguments = json.loads(
            tool_call.function.arguments
        )

    except (TypeError, json.JSONDecodeError) as error:

        raise ValueError("Invalid JSON tool arguments.") from error

    if not isinstance(arguments, dict):

        raise ValueError("Tool arguments must be an object.")

    return message, tool_call, arguments


# ==========================================
# 6. VALIDATE TOOL ARGUMENTS
# ==========================================

def validate_arguments(arguments, expected_key):

    if set(arguments.keys()) != {expected_key}:

        raise ValueError(
            f"Expected only the argument {expected_key}."
        )

    value = arguments[expected_key]

    if not isinstance(value, str) or not value.strip():

        raise ValueError(
            f"{expected_key} must be a non-empty string."
        )

    return value.strip()


# ==========================================
# 7. VALIDATE FINAL RESPONSE
# ==========================================

def validate_final_response(
    result,
    book_result,
    availability_result
):

    # BOOK NOT FOUND

    if not book_result["found"]:

        if result.status != "not_found":

            raise ValueError(
                "Incorrect status for unknown book."
            )

        if result.book_id is not None:

            raise ValueError(
                "Unknown book must have a null book ID."
            )

        if (
            result.book_title.strip().casefold()
            != book_result["title"].strip().casefold()
        ):

            raise ValueError("Incorrect book title.")

        return result

    # BOOK FOUND

    if availability_result is None:

        raise ValueError("Availability result is missing.")

    if not availability_result["found"]:

        raise ValueError("Book ID was not found.")

    expected_id = book_result["book_id"]

    expected_title = book_result["title"]

    copies = availability_result["available_copies"]

    expected_status = (
        "available"
        if copies > 0
        else "unavailable"
    )

    if result.book_id != expected_id:

        raise ValueError("Incorrect book ID.")

    if (
        result.book_title.strip().casefold()
        != expected_title.strip().casefold()
    ):

        raise ValueError("Incorrect book title.")

    if result.status != expected_status:

        raise ValueError("Incorrect availability status.")

    # Check exact copy count in the response message

    pattern = (
        r"(?<!\d)"
        + re.escape(str(copies))
        + r"(?!\d)"
    )

    if not re.search(pattern, result.message):

        raise ValueError(
            "The response must mention the exact number "
            "of available copies."
        )

    return result


# ==========================================
# 8. MAIN WORKFLOW
# ==========================================

def run_workflow(client, model, question):

    book_title = question

    book_id = None

    try:

        # Conversation history

        messages = [

            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },

            {
                "role": "user",
                "content": question
            }

        ]

        # ==================================
        # STAGE A: FIND BOOK
        # ==================================

        print("\n[STEP 1] Searching for the book...")

        assistant_message, tool_call, arguments = (
            request_tool_call(

                client,

                model,

                messages,

                find_book_tool,

                "find_book"
            )
        )

        title = validate_arguments(arguments, "title")

        # Add assistant tool request to history

        messages.append(

            assistant_message.model_dump(
                exclude_none=True
            )
        )

        # Python executes find_book

        book_result = find_book(title)

        print("\nTool executed: find_book")

        print(
            json.dumps(
                book_result,
                indent=2,
                ensure_ascii=False
            )
        )

        # Return tool result to model

        messages.append({

            "role": "tool",

            "tool_call_id": tool_call.id,

            "content": json.dumps(
                book_result,
                ensure_ascii=False
            )
        })

        book_title = book_result["title"]

        # ==================================
        # STAGE B: CHECK AVAILABILITY
        # ==================================

        availability_result = None

        if book_result["found"]:

            book_id = book_result["book_id"]

            print("\n[STEP 2] Checking availability...")

            assistant_message, tool_call, arguments = (
                request_tool_call(

                    client,

                    model,

                    messages,

                    check_availability_tool,

                    "check_availability"
                )
            )

            requested_id = validate_arguments(
                arguments,
                "book_id"
            )

            # Verify the requested ID

            if requested_id != book_id:

                raise ValueError(
                    "The requested ID does not match "
                    "the ID returned by find_book."
                )

            # Add assistant request

            messages.append(

                assistant_message.model_dump(
                    exclude_none=True
                )
            )

            # Python executes availability check

            availability_result = check_availability(
                book_id
            )

            print("\nTool executed: check_availability")

            print(
                json.dumps(
                    availability_result,
                    indent=2,
                    ensure_ascii=False
                )
            )

            # Return tool result

            messages.append({

                "role": "tool",

                "tool_call_id": tool_call.id,

                "content": json.dumps(
                    availability_result,
                    ensure_ascii=False
                )
            })

        else:

            print(
                "\nBook not found. "
                "Skipping availability check."
            )

        # ==================================
        # STAGE C: FINAL STRUCTURED RESPONSE
        # ==================================

        print("\n[STEP 3] Generating final response...")

        final_instruction = """

        Produce the final response using LibraryResponse.

        Use only the observed tool results.

        Rules:

        If the book was not found:
        - status = not_found
        - book_id = null

        If the book was found and copies > 0:
        - status = available

        If the book was found and copies = 0:
        - status = unavailable

        The book title and book ID must match
        the tool results.

        Include the exact number of copies
        as a numeral in the message.

        Do not invent information.

        """

        messages.append({

            "role": "user",

            "content": final_instruction
        })

        # Final request WITHOUT tools

        final_response = client.beta.chat.completions.parse(

            model=model,

            messages=messages,

            response_format=LibraryResponse,

            max_tokens=2048
        )

        message = final_response.choices[0].message

        if message.refusal:

            raise ValueError(
                "The model refused to provide a final answer."
            )

        result = message.parsed

        if result is None:

            raise ValueError(
                "No parsed final answer returned."
            )

        # Validate factual consistency

        result = validate_final_response(

            result,

            book_result,

            availability_result
        )

        print("\nFinal response successfully validated!")

        return result

    except Exception as error:

        print(
            f"\nWorkflow error: {type(error).__name__}"
        )

        return LibraryResponse(

            book_title=book_title,

            book_id=book_id,

            status="error",

            message=(
                "The application could not complete "
                "the library request. Check the API "
                "configuration, tool execution and "
                "structured-output compatibility."
            )
        )


# ==========================================
# 9. APPLICATION ENTRY POINT
# ==========================================

def main():

    print("=" * 50)

    print("          LIBRARY ASSISTANT")

    print("=" * 50)

    question = input(
        "\nEnter your question: "
    ).strip()

    if not question:

        print("\nPlease enter a valid question.")

        return

    try:

        client, model = create_client()

    except Exception as error:

        print(
            f"\nConfiguration error: {type(error).__name__}"
        )

        result = LibraryResponse(

            book_title=question,

            book_id=None,

            status="error",

            message=(
                "Check your NVIDIA API key "
                "and environment configuration."
            )
        )

        print("\nFinal result:")

        print(result.model_dump_json(indent=2))

        return

    result = run_workflow(

        client,

        model,

        question
    )

    print("\n" + "=" * 50)

    print("FINAL RESULT")

    print("=" * 50)

    print(
        result.model_dump_json(indent=2)
    )


if __name__ == "__main__":

    main()