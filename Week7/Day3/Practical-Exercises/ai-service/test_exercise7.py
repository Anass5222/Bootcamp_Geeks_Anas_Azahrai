
import requests


def main():

    url = (
        "http://127.0.0.1:3001/"
        "internal/orders/A104"
    )

    response = requests.get(
        url,
        timeout=3
    )

    print(
        "EXERCISE 7 - Direct API access "
        "without service headers"
    )

    print("HTTP status:", response.status_code)

    print("Response:", response.json())

    assert response.status_code == 401

    assert (
        response.json().get("error")
        == "Unauthorized service request."
    )

    print(
        "PASS: Internal API rejected a request "
        "without the service token."
    )


if __name__ == "__main__":
    main()
