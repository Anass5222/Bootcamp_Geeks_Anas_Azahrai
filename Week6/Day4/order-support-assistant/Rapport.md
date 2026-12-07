RAPPORT 

Projet : Order Support Assistant – Tool Calling

Objectif :

Développer une application d'assistance client intégrant un modèle d'intelligence artificielle capable d'utiliser des outils externes pour récupérer les informations des commandes.

 EXERCICE 1 – INSPECT AN INVOCATION

Objectif

Identifier les différentes étapes de l'exécution d'un outil lorsqu'un utilisateur demande des informations sur une commande.

Entrée du test

Check order A104.

Résultat 

Nom de l'outil :

get_order_status

Arguments transmis :

{
  "order_id": "A104"
}

Handler exécuté :

get_order_status(order_id)

Fonction dispatcher :

execute_tool()

Endpoint HTTP appelé :

GET http://127.0.0.1:3001/internal/orders/A104

Résultat de l'API

{
  "ok": true,
  "order": {
    "order_id": "A104",
    "status": "shipped",
    "delivery_estimate": "2–3 business days"
  }
}

Réponse finale

Order A104 has shipped.
The estimated delivery time is 2–3 business days.

Interprétation

Le modèle identifie le besoin de consulter une commande et sélectionne l'outil get_order_status.

L'application valide les arguments, exécute le handler Python et appelle l'API Express.

Le résultat obtenu est ensuite transmis au modèle pour générer la réponse finale.

Conclusion

L'exercice démontre le fonctionnement du Tool Calling et la communication entre le modèle IA, les fonctions Python et l'API REST.


EXERCICE 2 – TEST MISSING INFORMATION

Objectif

Vérifier que l'application sait gérer une demande lorsque l'identifiant de commande est absent.

Entrée du test

Where is my order?

Réponse attendue

Could you please provide your order ID?
For example, A104.

Résultat dans Tool Activity

{
  "answer": "Could you please provide your order ID?",
  "tool_events": []
}

Interprétation

L'utilisateur demande des informations sur une commande, mais ne fournit aucun identifiant.

Le modèle doit demander une clarification au lieu de choisir un identifiant arbitraire.

L'application ne doit donc pas effectuer de requête HTTP pour une commande inconnue.

Si le modèle tente malgré tout de demander un outil avec un identifiant inventé, le dispatcher doit rejeter cet identifiant.

Conclusion

L'exercice vérifie la gestion des informations manquantes et empêche l'application de considérer un identifiant inventé comme une donnée fiable.

EXERCICE 3 – TEST VALIDATION DIRECTLY

Objectif

Vérifier que le dispatcher rejette les arguments invalides et les noms d'outils inconnus avant toute requête HTTP.

Test 1 : identifiant invalide

Code utilisé

execute_tool(
    name="get_order_status",
    arguments={"order_id": 104},
    user_message="Where is A104?",
)

Résultat 

{
  "ok": false,
  "error": {
    "code": "invalid_arguments",
    "message": "The order ID must use a format such as A104."
  }
}

Explication

La valeur 104 est un entier alors que le schéma exige une chaîne de caractères correspondant au format A suivi de trois chiffres.

La validation Pydantic rejette donc cet argument avant l'exécution du handler.

Test 2 : outil inconnu

Code utilisé

execute_tool(
    name="unknown_operation",
    arguments={},
    user_message="Hello",
)

Résultat attendu

{
  "ok": false,
  "error": {
    "code": "unknown_tool",
    "message": "The requested operation is unavailable."
  }
}

Explication

Le dispatcher utilise une liste d'outils autorisés :

TOOL_HANDLERS = {
    "get_order_status": get_order_status,
}

L'outil unknown_operation n'est pas enregistré. Il est donc rejeté.

Test 3 : vérifier l'absence de requête HTTP

Code utilisé

from unittest.mock import patch
from tools import execute_tool

with patch("tools.requests.get") as mock_get:

    result1 = execute_tool(
        name="get_order_status",
        arguments={"order_id": 104},
        user_message="Where is A104?",
    )

    result2 = execute_tool(
        name="unknown_operation",
        arguments={},
        user_message="Hello",
    )

    print(result1)
    print(result2)

    print(mock_get.call_count)

    assert mock_get.call_count == 0

Résultat 

Conclusion

Les deux opérations sont rejetées avant tout appel HTTP. La validation des arguments et le contrôle de la liste des outils autorisés protègent l'application contre les exécutions non valides.

EXERCICE 4 – ADD A SYNTHETIC ORDER

Objectif

Ajouter une nouvelle commande synthétique dans l'API Express et vérifier que l'outil peut récupérer ses informations sans modifier son schéma.

Nouvelle commande ajoutée

A407: {
  order_id: "A407",
  status: "processing",
  delivery_estimate: null,
},

Cette commande est ajoutée dans l'objet orders du fichier backend/server.js.

Test 1 : vérifier directement l'API

curl http://127.0.0.1:3001/internal/orders/A407

Résultat attendu

{
  "order_id": "A407",
  "status": "processing",
  "delivery_estimate": null
}

Test 2 : interroger l'assistant

Entrée :

Check order A407.

Réponse attendue

Order A407 is currently being processed.

Résultat dans Tool Activity

{
  "name": "get_order_status",
  "status": "success",
  "result": {
    "ok": true,
    "order": {
      "order_id": "A407",
      "status": "processing",
      "delivery_estimate": null
    }
  }
}

Interprétation

Le nouvel identifiant A407 respecte le schéma Pydantic déjà défini.

Il n'est donc pas nécessaire de modifier la définition de l'outil get_order_status.

Le même handler permet de récupérer les informations de plusieurs commandes.

Conclusion

L'exercice démontre la réutilisabilité de l'outil et la possibilité d'ajouter de nouvelles données sans modifier son interface.

EXERCICE 5 – CHANGE A RESULT

Objectif

Vérifier que la réponse de l'assistant évolue lorsque les données de la commande changent dans le système externe.

État initial de la commande A104

A104: {
  order_id: "A104",
  status: "shipped",
  delivery_estimate: "2–3 business days",
},

Modification effectuée

A104: {
  order_id: "A104",
  status: "delivered",
  delivery_estimate: null,
},

Test 1 : vérifier les nouvelles données de l'API

curl http://127.0.0.1:3001/internal/orders/A104

Résultat attendu

{
  "order_id": "A104",
  "status": "delivered",
  "delivery_estimate": null
}

Test 2 : envoyer une nouvelle demande

Check order A104.

Réponse attendue

Order A104 is marked as delivered.

Interprétation

Après la modification des données dans Express, le handler récupère le nouveau statut de la commande.

Le modèle reçoit le résultat actualisé et produit une nouvelle réponse.

Il ne doit pas inventer une heure de livraison, une date de réception ou une personne ayant réceptionné le colis.

Conclusion

L'exercice démontre que les réponses de l'assistant peuvent être basées sur des données externes actualisées, sans entraîner à nouveau le modèle.

6. RAPPORT GLOBAL DES TESTS

6.1 Tests automatisés

Les tests Python sont répartis entre les fichiers suivants :

tests/test_tools.py

tests/test_tool_chat.py

tests/test_app.py

Les tests du handler vérifient les résultats des appels API, la validation des arguments et la gestion des erreurs.

Les tests du Tool Calling vérifient la conservation du message de l'assistant, l'identifiant de l'invocation et le retour du résultat au modèle.

Les tests Flask vérifient les routes, les entrées invalides et les réponses HTTP.

6.3 Exécution des tests

Commande utilisée :

python3 -m unittest discover -s tests -v

Résultats précédemment obtenus dans l'environnement de préparation du projet :

test_tools.py       : 9 tests réussis
test_tool_chat.py   : 4 tests réussis

TOTAL : 13 tests réussis

Les 13 tests correspondent aux deux premières suites. Les sept tests de test_app.py doivent également être exécutés séparément sur l'environnement local.

. CONCLUSION GÉNÉRALE

Ces exercices permis de développer une application de support client intégrant un modèle d'intelligence artificielle et des outils externes.

L'application repose sur une architecture distribuée composée de trois parties principales :

React assure l'interface utilisateur.

Express expose les endpoints REST et transmet les demandes au service IA.

Flask communique avec le modèle et exécute les outils Python.

Le mécanisme de Tool Calling permet au modèle de demander l'exécution d'une opération spécifique, tandis que l'application reste responsable de la validation des arguments et de l'exécution réelle.

Les cinq exercices ont permis d'étudier l'inspection d'une invocation, la gestion des informations manquantes, la validation des arguments, l'ajout de commandes et l'actualisation des réponses à partir de données externes.

Les tests automatisés vérifient les principales fonctions du dispatcher et du cycle de Tool Calling. Les tests d'intégration complets restent à confirmer sur l'environnement local.

Résultat général : le projet constitue une base fonctionnelle de démonstration permettant de comprendre l'intégration entre intelligence artificielle, outils Python et API REST.