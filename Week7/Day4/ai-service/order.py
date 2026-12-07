ORDERS = {
    "A104": {
        "order_id": "A104",
        "status": "delivered",
        "item": "Wireless Headphones",
        "delivery_date": "2026-11-25",
        "tracking_number": "TRK-A104"
    },
    "A205": {
        "order_id": "A205",
        "status": "shipped",
        "item": "Laptop Stand",
        "delivery_date": None,
        "tracking_number": "TRK-A205"
    }
}


def get_order(order_id):
    """
    Recherche une commande à partir de son identifiant.
    """
    if not isinstance(order_id, str):
        return None

    order_id = order_id.strip().upper()

    return ORDERS.get(order_id)