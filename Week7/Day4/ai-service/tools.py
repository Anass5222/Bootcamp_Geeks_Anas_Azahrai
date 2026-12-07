import re

from policies import search_policy
from order import get_order


def execute_tool(tool_name, arguments):
    """
    Exécute un outil après vérification de ses arguments.
    """

    if not isinstance(arguments, dict):
        return {
            "error": "Les arguments doivent être un dictionnaire."
        }

    if tool_name == "search_policy":
        query = arguments.get("query")

        if not isinstance(query, str) or not query.strip():
            return {
                "error": "La question de recherche est obligatoire."
            }

        return search_policy(query)

    if tool_name == "get_order":
        order_id = arguments.get("order_id")

        if not isinstance(order_id, str):
            return {
                "error": "Identifiant de commande invalide."
            }

        order_id = order_id.strip().upper()

        if not re.fullmatch(r"A\d{3}", order_id):
            return {
                "error": "Format attendu : A suivi de trois chiffres."
            }

        order = get_order(order_id)

        if order is None:
            return {
                "error": "Commande introuvable."
            }

        return order

    return {
        "error": f"Outil inconnu : {tool_name}"
    }


def get_available_tools():
    """
    Liste des outils disponibles.
    """

    return [
        {
            "name": "search_policy",
            "description": "Recherche les informations dans les politiques de l'entreprise."
        },
        {
            "name": "get_order",
            "description": "Récupère les informations d'une commande."
        }
    ]