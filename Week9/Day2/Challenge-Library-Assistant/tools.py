import json
from pathlib import Path


# ==========================================
# BOOKS DATABASE
# ==========================================

BOOKS_FILE = Path(__file__).resolve().parent / "books.json"


# ==========================================
# LOAD BOOKS
# ==========================================

def load_books():

    if not BOOKS_FILE.exists():

        raise FileNotFoundError(
            "The books.json file was not found."
        )

    try:

        with open(BOOKS_FILE, "r", encoding="utf-8") as file:

            books = json.load(file)

    except json.JSONDecodeError as error:

        raise ValueError(
            "Invalid JSON in books.json."
        ) from error

    if not isinstance(books, list):

        raise ValueError(
            "Books database must be a list."
        )

    required_fields = {
        "book_id",
        "title",
        "available_copies"
    }

    for book in books:

        if not isinstance(book, dict):

            raise ValueError("Invalid book record.")

        if not required_fields.issubset(book):

            raise ValueError("Missing book information.")

        if not isinstance(book["book_id"], str):

            raise ValueError("Invalid book ID.")

        if not isinstance(book["title"], str):

            raise ValueError("Invalid book title.")

        copies = book["available_copies"]

        if type(copies) is not int or copies < 0:

            raise ValueError("Invalid available copies.")

    return books


# ==========================================
# TOOL A: FIND BOOK
# ==========================================

def find_book(title):

    """
    Find a book using its title.
    Case-insensitive exact matching.
    """

    if not isinstance(title, str) or not title.strip():

        raise ValueError("A valid title is required.")

    books = load_books()

    for book in books:

        if (
            book["title"].strip().casefold()
            == title.strip().casefold()
        ):

            return {
                "found": True,
                "book_id": book["book_id"],
                "title": book["title"]
            }

    return {
        "found": False,
        "book_id": None,
        "title": title.strip()
    }


# ==========================================
# TOOL B: CHECK AVAILABILITY
# ==========================================

def check_availability(book_id):

    """
    Check the number of available copies
    using the book ID.
    """

    if not isinstance(book_id, str) or not book_id.strip():

        raise ValueError("A valid book ID is required.")

    books = load_books()

    for book in books:

        if book["book_id"] == book_id:

            return {
                "found": True,
                "book_id": book_id,
                "available_copies": book["available_copies"]
            }

    return {
        "found": False,
        "book_id": book_id,
        "available_copies": None,
        "error": "book_id_not_found"
    }