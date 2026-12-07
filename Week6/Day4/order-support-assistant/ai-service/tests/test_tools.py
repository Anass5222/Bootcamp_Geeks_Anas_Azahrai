import unittest

from unittest.mock import Mock, patch

import requests

from tools import (
    execute_tool,
    get_order_status,
)


class ToolExecutionTests(unittest.TestCase):

    def make_response(
        self,
        status_code=200,
        payload=None,
    ):

        response = Mock()

        response.status_code = status_code

        response.json.return_value = payload or {
            "order_id": "A104",
            "status": "shipped",
            "delivery_estimate": "2–3 business days",
        }

        def raise_for_status():

            if status_code >= 400:
                raise requests.HTTPError(
                    f"HTTP {status_code}"
                )

        response.raise_for_status.side_effect = (
            raise_for_status
        )

        return response

    @patch("tools.requests.get")
    def test_order_status_success(self, mock_get):

        mock_get.return_value = self.make_response()

        result = execute_tool(
            name="get_order_status",
            arguments={"order_id": "A104"},
            user_message="Where is order A104?",
        )

        self.assertTrue(result["ok"])

        self.assertEqual(
            result["order"]["status"],
            "shipped",
        )

        mock_get.assert_called_once()

        self.assertIn(
            "/A104",
            mock_get.call_args.args[0],
        )

    @patch("tools.requests.get")
    def test_integer_order_id_rejected_without_http(
        self,
        mock_get,
    ):

        result = execute_tool(
            name="get_order_status",
            arguments={"order_id": 104},
            user_message="Where is A104?",
        )

        self.assertEqual(
            result["error"]["code"],
            "invalid_arguments",
        )

        mock_get.assert_not_called()

    @patch("tools.requests.get")
    def test_unknown_tool_rejected_without_http(
        self,
        mock_get,
    ):

        result = execute_tool(
            name="unknown_operation",
            arguments={},
            user_message="Hello",
        )

        self.assertEqual(
            result["error"]["code"],
            "unknown_tool",
        )

        mock_get.assert_not_called()

    @patch("tools.requests.get")
    def test_id_not_in_original_message_rejected_without_http(
        self,
        mock_get,
    ):

        result = execute_tool(
            name="get_order_status",
            arguments={"order_id": "A104"},
            user_message="Where is my package?",
        )

        self.assertEqual(
            result["error"]["code"],
            "unsupported_order_id",
        )

        mock_get.assert_not_called()

    @patch("tools.requests.get")
    def test_lowercase_id_is_normalized(
        self,
        mock_get,
    ):

        mock_get.return_value = self.make_response()

        result = execute_tool(
            name="get_order_status",
            arguments={"order_id": "a104"},
            user_message="Check order a104.",
        )

        self.assertTrue(result["ok"])

        self.assertIn(
            "/A104",
            mock_get.call_args.args[0],
        )

    @patch("tools.requests.get")
    def test_order_not_found(self, mock_get):

        mock_get.return_value = self.make_response(
            status_code=404
        )

        result = get_order_status("A999")

        self.assertEqual(
            result["error"]["code"],
            "order_not_found",
        )

    @patch(
        "tools.requests.get",
        side_effect=requests.Timeout,
    )
    def test_api_timeout(self, mock_get):

        result = get_order_status("A104")

        self.assertEqual(
            result["error"]["code"],
            "order_api_timeout",
        )

        mock_get.assert_called_once()

    @patch("tools.requests.get")
    def test_api_unavailable(self, mock_get):

        mock_get.return_value = self.make_response(
            status_code=503
        )

        result = get_order_status("A104")

        self.assertEqual(
            result["error"]["code"],
            "order_api_unavailable",
        )

    @patch("tools.requests.get")
    def test_invalid_api_payload_rejected(
        self,
        mock_get,
    ):

        mock_get.return_value = self.make_response(
            payload={
                "order_id": "A104",
                "status": "cancelled_by_ai",
                "delivery_estimate": None,
            }
        )

        result = get_order_status("A104")

        self.assertEqual(
            result["error"]["code"],
            "invalid_api_response",
        )


if __name__ == "__main__":
    unittest.main()