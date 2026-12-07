import unittest

from unittest.mock import patch

import app as app_module


class FlaskRouteTests(unittest.TestCase):

    def setUp(self):

        app_module.app.config["TESTING"] = True

        self.client = (
            app_module.app.test_client()
        )

    def test_health(self):

        response = self.client.get("/health")

        self.assertEqual(
            response.status_code,
            200,
        )

        self.assertEqual(
            response.get_json()["service"],
            "ai-service",
        )

    def test_reject_non_json_body(self):

        response = self.client.post(
            "/assist",
            data="not json",
        )

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_reject_empty_message(self):

        response = self.client.post(
            "/assist",
            json={"message": "   "},
        )

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_reject_non_string_message(self):

        response = self.client.post(
            "/assist",
            json={"message": 104},
        )

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_reject_message_over_limit(self):

        response = self.client.post(
            "/assist",
            json={
                "message": "x" * 2001
            },
        )

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_unconfigured_provider_returns_503(self):

        with patch.object(
            app_module,
            "client",
            None,
        ):

            response = self.client.post(
                "/assist",
                json={
                    "message": "Check order A104."
                },
            )

        self.assertEqual(
            response.status_code,
            503,
        )

    def test_successful_assistant_response(self):

        expected = {
            "answer": "Order A104 has shipped.",
            "tool_events": [],
        }

        with patch.object(
            app_module,
            "client",
            object(),
        ), patch.object(
            app_module,
            "model",
            "test-model",
        ), patch.object(
            app_module,
            "answer_with_tool",
            return_value=expected,
        ):

            response = self.client.post(
                "/assist",
                json={
                    "message": "Check order A104."
                },
            )

        self.assertEqual(
            response.status_code,
            200,
        )

        self.assertEqual(
            response.get_json(),
            expected,
        )


if __name__ == "__main__":
    unittest.main()