# Library Assistant with Tools and Structured Output

## 1. Project Description

This project is a Python terminal application
that helps students find library books and
check their availability.

The application uses:

- NVIDIA nemotron-3.5-lightning-30b-a3b
- OpenAI Python SDK
- Python Tools
- Pydantic
- JSON

## 2. Project Architecture

library-assistant/

    app.py
    tools.py
    schemas.py

    check_connection.py
    check_structured_output.py

    books.json

    requirements.txt
    .env
    .env.example
    .gitignore

    README.md

## 3. Installation

Create a virtual environment:

    python3 -m venv .venv

Activate it on macOS:

    source .venv/bin/activate

Install dependencies:

    python -m pip install -r requirements.txt

## 4. Configuration

Create  .env file:

    cp .env.example .env

 NVIDIA API key:

    NVIDIA_API_KEY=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
    BASE_URL=https://integrate.api.nvidia.com/v1
    MODEL=nvidia/nemotron-3.5-lightning-30b-a3b

## 5. Check NVIDIA Connection

    python check_connection.py

## 6. Check Structured Output

    python check_structured_output.py

## 7. Run the Application

    python app.py

## 8. Example Questions

- Is Python Basics available?
- Can I borrow Introduction to AI?
- Do you have Learning Databases?
- Is Advanced Robotics available?

## 9. Expected Results

| Book | Status | Copies |
|------|--------|--------|
| Python Basics | available | 3 |
| Introduction to AI | unavailable | 0 |
| Learning Databases | available | 2 |
| Advanced Robotics | not_found | null |

## 10. Security

Never commit  .env file.

Never share  NVIDIA API key.

## 11. Main Concepts

- Function Calling
- Tool Execution
- JSON Schema
- Conversation Messages
- Structured Output
- Pydantic Validation
- Error Handling