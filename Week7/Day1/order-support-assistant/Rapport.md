RAPPORT DES REPONSES EXERCICES

Conversation Memory – Order Support Assistant

Introduction

L'objectif de ce travail pratique est d'améliorer une application d'assistance client basée sur l'intelligence artificielle en ajoutant un système de mémoire conversationnelle persistante.

Dans la première version de l'application, chaque requête HTTP envoyée au modèle IA contenait uniquement le nouveau message de l'utilisateur. Par conséquent, l'assistant ne pouvait pas exploiter les informations communiquées dans les messages précédents.

Pour résoudre ce problème, une mémoire conversationnelle a été intégrée à l'application en utilisant SQLite.

L'architecture repose sur quatre technologies principales :

React : interface utilisateur et gestion des conversations.

Express : backend et transmission des requêtes.

Flask et Python : service IA et exécution des outils.

SQLite : stockage permanent des conversations.

Le système permet de créer des conversations, de conserver les échanges, de restaurer l'historique et de transmettre les informations pertinentes au modèle IA.

Exercice 1 – Continue a request

Objectif :

Vérifier que l'assistant peut retrouver une référence de commande communiquée dans un message précédent, sans que l'utilisateur ait besoin de la répéter.

Tests effectués dans le scénario :

Premier message :

My order number is A104.

Deuxième message :

Check its current status.

Résultat  :

L'application récupère l'historique de la conversation depuis SQLite. Le modèle retrouve la référence A104 dans le précédent message utilisateur.

L'agent déclenche ensuite l'outil get_order_status pour obtenir le statut actuel de la commande.

Dans le jeu de données synthétique, le statut initial de A104 est :

{
  "order_id": "A104",
  "status": "shipped"
}

Réponse de l'assistant :

Your order A104 has shipped.

Interprétation :

Cet exercice montre que la mémoire conversationnelle permet de conserver les références importantes et de les réutiliser dans les demandes suivantes.

Exercice 2 – Use a follow-up question

Objectif :

Vérifier la capacité de l'assistant à comprendre une question complémentaire qui utilise un pronom faisant référence à une commande déjà mentionnée.

Question envoyée :

What should I do if it arrives late?

Résultat :

L'assistant analyse l'historique précédent pour comprendre que le mot « it » désigne la commande A104.

Il utilise ensuite l'outil get_delivery_policy afin de récupérer les informations concernant les retards de livraison.

Réponse :

Check the latest tracking information.
Compare the delivery date with the estimated delivery date.
Contact customer support if your order is past
its estimated delivery date.

Interprétation :

La mémoire permet de comprendre le contexte d'une question sans demander à l'utilisateur de répéter toutes les informations.

L'assistant utilise les informations fournies par l'outil métier au lieu d'inventer une politique commerciale.

Exercice 4 – Restart Flask

Objectif :

Vérifier la persistance des conversations après le redémarrage du service Flask.

Démarche :

Créer une conversation.

Envoyer plusieurs messages.

Arrêter Flask.

Redémarrer Flask avec python3 app.py.

Recharger l'application React.

Vérifier la restauration des anciens échanges.

Résultat  :

Les messages restent disponibles après le redémarrage du serveur.

La base de données utilisée est :

ai-service/conversations.db

Interprétation :

SQLite assure la conservation des données sur le disque.

Contrairement à une simple variable Python, les informations enregistrées dans la base ne disparaissent pas lors de l'arrêt du serveur.

Cet exercice démontre l'intérêt d'une mémoire persistante.

Exercice 5 – Test a fresh conversation

Objectif :

Vérifier que deux conversations différentes possèdent des historiques indépendants.


What is my order number?

Résultat :

Could you provide your order number?

L'assistant ne doit pas récupérer A104 depuis une ancienne conversation.

Interprétation :

Chaque conversation possède un identifiant unique.

Lorsqu'une nouvelle conversation est créée, son historique commence vide. Les informations de l'ancienne conversation ne sont donc pas transmises au modèle.

Exercice 7 – Check freshness

Objectif :

Vérifier que l'assistant récupère les informations commerciales actualisées au lieu de réutiliser un ancien statut enregistré dans l'historique.

Première étape :

L'utilisateur demande :

Check A104's current status.

L'API retourne :

{
  "order_id": "A104",
  "status": "shipped"
}

Deuxième étape :

Le statut de la commande est modifié dans le fichier synthétique orders.json :

{
  "A104": {
    "order_id": "A104",
    "status": "delivered",
    "estimated_delivery": "2026-12-03",
    "tracking_number": "TRACK-A104"
  }
}

Troisième étape :

L'utilisateur demande :

Check its current status again.

Résultat :

Your order A104 has been delivered.

Interprétation :

L'historique conserve les anciennes observations, mais il ne représente pas nécessairement l'état actuel d'une commande.

La mémoire conversationnelle sert à identifier la commande concernée. L'API métier reste la source de vérité pour récupérer son statut actuel.

Exercice 8 – Inspect context trimming

Objectif :

Vérifier que l'application conserve l'intégralité des conversations dans SQLite, tout en limitant la quantité d'historique envoyée au modèle IA.

Code étudié :

retained_turns = (history_turns or [])[-4:]

Exemple :

Supposons que la base SQLite contienne six tours de conversation.

Turn 1
Turn 2
Turn 3
Turn 4
Turn 5
Turn 6

Le modèle reçoit uniquement :

Turn 3
Turn 4
Turn 5
Turn 6

Puis le nouveau message de l'utilisateur est ajouté.

Résultat :

Nombre de tours stockés : 6.

Nombre de tours précédents transmis au modèle : 4.

Nombre de nouveaux messages utilisateur : 1.

Interprétation :

La limitation du contexte permet de réduire la quantité d'informations transmise au modèle.

Cependant, les anciens tours restent enregistrés dans SQLite.

La sélection s'effectue par tours complets afin de préserver les demandes d'outils, leurs résultats et les réponses associées.

Conclusion générale

Ce travail pratique a permis de mettre en place une architecture de mémoire conversationnelle pour un assistant de support client utilisant l'intelligence artificielle.

L'intégration de SQLite permet de conserver durablement les conversations. Flask récupère les données enregistrées et les transmet à l'agent IA. Express assure la communication entre les services et React fournit une interface permettant de consulter, créer et poursuivre plusieurs conversations.

Les huit exercices permettent d'étudier les principales fonctionnalités du système :

