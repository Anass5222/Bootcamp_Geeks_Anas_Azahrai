Exercice 1 – Exécuter une séquence dépendante

Demande utilisateur :

Check order A205, then find the policy relevant to its current status.

Déroulement de l'exécution :

L'agent reçoit la demande de l'utilisateur.

Le modèle demande l'exécution de get_order_status avec l'identifiant A205.

Le serveur Express retourne le statut de la commande : processing.

Le modèle reçoit ce résultat et demande l'exécution de search_policy en utilisant le statut de la commande.

La recherche retourne la politique processing-orders.

Le modèle génère la réponse finale.

Résultat de la recherche de commande :

{
  "order_id": "A205",
  "status": "processing",
  "delivery_estimate": null
}

Résultat de la recherche de politique :

{
  "ok": true,
  "matches": [
    {
      "id": "processing-orders",
      "title": "Orders being prepared",
      "text": "An order marked processing is being prepared. A delivery estimate may not yet be available. Contact support if you need help with its progress."
    }
  ]
}

Réponse de l'assistant :

La commande A205 est actuellement en cours de traitement. Selon la politique du magasin, la commande est en cours de préparation. Une estimation de livraison peut ne pas être encore disponible. Il est conseillé de contacter le service client pour obtenir davantage d'informations sur son avancement.

Conclusion de l'exercice :

La séquence dépendante fonctionne correctement. Le deuxième outil utilise les informations obtenues lors de l'exécution du premier outil. Cela permet à l'agent de prendre des décisions en fonction des résultats précédemment reçus.

Exercice 2 – Comparer différentes demandes

Deux demandes différentes ont été testées afin d'observer la sélection des outils par l'agent.

Test A

Demande utilisateur :

Where is order A104?

Déroulement attendu :

Appel du modèle 1
        |
        v
get_order_status(A104)
        |
        v
Statut : shipped
        |
        v
Génération de la réponse finale

Réponse de l'assistant :

La commande A104 a été expédiée. Son délai de livraison estimé est de 2 à 3 jours ouvrables.

Test B

Demande utilisateur :

Check order A104 and explain the relevant delivery-delay guidance.

Déroulement attendu :

Appel du modèle 1
        |
        v
get_order_status(A104)
        |
        v
Statut : shipped
        |
        v
Appel du modèle 2
        |
        v
search_policy("shipped delivery delay")
        |
        v
Appel du modèle 3
        |
        v
Réponse finale

Réponse de l'assistant :

La commande A104 a été expédiée et son délai de livraison estimé est de 2 à 3 jours ouvrables. Si ce délai est dépassé, la politique du magasin recommande de contacter le service client en fournissant la référence de la commande afin que l'expédition puisse être examinée.

Comparaison des deux tests :

Élément

Test A

Test B

Recherche de commande

Oui

Oui

Recherche de politique

Non

Oui

Nombre d'appels aux outils

Normalement 1

Normalement 2

Nombre d'appels au modèle

Variable

Variable

Réponse finale

Statut de la commande

Statut et politique de livraison

Conclusion de l'exercice :

L'agent sélectionne les outils en fonction de la demande de l'utilisateur. La première question nécessite uniquement la récupération du statut de la commande. La deuxième nécessite également une recherche de politique de livraison.

Exercice 3 – Tester l'absence d'informations

Demande utilisateur :

Check my order and explain what I should do next.

Comportement  :

L'agent constate que le numéro de commande est absent. Il doit donc demander une clarification à l'utilisateur avant de rechercher la commande.

Réponse de l'assistant :

Pouvez-vous me communiquer votre numéro de commande afin que je puisse vérifier son statut et rechercher la politique correspondante ?

Déroulement  :

Réception de la demande
        |
        v
Analyse par le modèle
        |
        v
Numéro de commande absent
        |
        v
Demande de clarification

Aucun appel à get_order_status ne doit être effectué.

Conclusion de l'exercice :

L'assistant ne doit pas inventer un numéro de commande ni rechercher une commande arbitraire. Il doit demander les informations manquantes à l'utilisateur.

Exercice 4 – Tester les appels indépendants

Demande utilisateur :

Compare the statuses of orders A104 and A205.

Dans cet exercice, les deux identifiants sont directement fournis par l'utilisateur.

Informations attendues :

Numéro de commande

Statut

Estimation de livraison

A104

Expédiée

2 à 3 jours ouvrables

A205

En cours de traitement

Non disponible

Premier scénario : deux outils demandés dans le même appel du modèle

Appel du modèle 1
        |
        |---- get_order_status(A104)
        |
        |---- get_order_status(A205)
        |
        v
Appel du modèle 2
        |
        v
Réponse finale

Deuxième scénario : appels effectués dans plusieurs itérations

Appel du modèle 1
        |
        v
get_order_status(A104)
        |
        v
Appel du modèle 2
        |
        v
get_order_status(A205)
        |
        v
Appel du modèle 3
        |
        v
Réponse finale

Réponse de l'assistant :

La commande A104 a été expédiée, tandis que la commande A205 est toujours en cours de traitement. La commande A104 est donc plus avancée dans le processus de livraison.

La livraison de A104 est estimée entre 2 et 3 jours ouvrables, tandis qu'aucune estimation n'est encore disponible pour A205.

Conclusion de l'exercice :

Les deux recherches de commandes sont indépendantes, car les identifiants nécessaires sont déjà disponibles dans la demande initiale. Le modèle peut demander l'exécution des deux outils dans une seule réponse ou dans plusieurs itérations.

Exercice 5 – Vérifier la limite des appels au modèle sans utiliser un véritable modèle IA

Objectif :

Vérifier le mécanisme d'arrêt de l'application sans effectuer de véritable requête auprès du fournisseur d'intelligence artificielle.

Pour cet exercice, une réponse fictive du modèle est créée à l'aide de la bibliothèque Python unittest.mock.

Configuration du test :

max_model_calls = 1

Le modèle simulé demande toujours l'exécution de l'outil :

get_order_status("A104")

Commande à exécuter dans le terminal :

python3 test_agent_limit.py

Résultat  :

Status: stopped
Stop reason: model_call_limit
Tool calls: 0

Explication :

L'application reçoit une demande d'exécution d'un outil, mais la limite maximale des appels au modèle est déjà atteinte.

Elle interrompt donc l'exécution avant de lancer l'outil, car aucun nouvel appel au modèle ne serait disponible pour interpréter le résultat obtenu.

Conclusion de l'exercice :

La limite des appels au modèle fonctionne correctement. Elle empêche l'application de poursuivre une exécution lorsqu'elle ne dispose plus du budget nécessaire pour continuer la boucle de l'agent.

Exercice 6 – Tester une commande inexistante

Demande utilisateur :

Check order A999 and explain its delivery status.

Déroulement attendu :

Appel du modèle 1
        |
        v
get_order_status(A999)
        |
        v
Commande introuvable
        |
        v
Le modèle reçoit le résultat de l'outil
        |
        v
Génération de la réponse finale

Résultat de l'outil :

{
  "ok": false,
  "error": {
    "code": "order_not_found",
    "message": "No order was found for reference A999."
  }
}

Réponse attendue de l'assistant :

Je n'ai pas trouvé la commande A999 dans les enregistrements du magasin. Veuillez vérifier votre numéro de commande ou contacter le service client pour obtenir de l'aide.

Conclusion de l'exercice :

L'application gère correctement le cas d'une commande inexistante. L'assistant doit informer l'utilisateur que la commande est introuvable sans inventer un statut de livraison ou prétendre que la commande a été annulée ou livrée.


Exercice 6 – Tester une commande inexistante

Demande utilisateur :

Check order A999 and explain its delivery status.

Déroulement attendu :

Appel du modèle 1
        |
        v
get_order_status(A999)
        |
        v
Commande introuvable
        |
        v
Le modèle reçoit le résultat de l'outil
        |
        v
Génération de la réponse finale

Résultat attendu de l'outil :

{
  "ok": false,
  "error": {
    "code": "order_not_found",
    "message": "No order was found for reference A999."
  }
}

Réponse attendue de l'assistant :

Je n'ai pas trouvé la commande A999 dans les enregistrements du magasin. Veuillez vérifier votre numéro de commande ou contacter le service client pour obtenir de l'aide.

Conclusion de l'exercice :

L'application gère correctement le cas d'une commande inexistante. L'assistant doit informer l'utilisateur que la commande est introuvable sans inventer un statut de livraison ou prétendre que la commande a été annulée ou livrée.

Conclusion générale

Ce travail pratique a permis de mettre en œuvre et de tester une boucle d'exécution d'un agent d'intelligence artificielle capable de traiter des demandes complexes nécessitant plusieurs opérations successives.

L'application développée est capable de :

Effectuer plusieurs appels au modèle pendant une même requête.

Sélectionner dynamiquement les outils selon les besoins de l'utilisateur.

Exécuter des opérations dépendantes et indépendantes.

Conserver les messages complets du modèle et les résultats des outils.

Valider les arguments des outils à l'aide de Pydantic.

Enregistrer les événements et les résultats d'exécution.

Appliquer des limites sur le nombre d'appels au modèle et aux outils.

Gérer les informations manquantes et les erreurs d'exécution.

La principale différence entre un workflow classique et une boucle d'exécution d'un agent réside dans la prise de décision. Dans un workflow classique, le développeur définit à l'avance l'ordre des opérations. Dans un agent, le modèle peut choisir la prochaine action en fonction des résultats obtenus pendant l'exécution.

Ce projet constitue ainsi une base pour le développement d'agents IA plus avancés, capables de gérer des tâches complexes et d'automatiser plusieurs opérations