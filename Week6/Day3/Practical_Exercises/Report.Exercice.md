Exercise 1 – Improve category definitions
Le problème est de différencier une demande de retour et un problème de remboursement.

Message client	Catégorie attendue	Pourquoi ?
Can I return an order that is still being delivered?	return_request	Le client demande à effectuer un retour.
My refund has not arrived.	payment_issue	Le remboursement est attendu mais n'a pas été reçu.
I want a refund for my purchase.	return_request	Le client demande un remboursement.
I was charged twice.	payment_issue	Il s'agit d'un problème de paiement.

La distinction retenue est donc :
- return_request : le client veut retourner un produit ou demander un remboursement.
- payment_issue : le client signale un problème de paiement ou un remboursement déjà demandé, mais non reçu.

Exercise 2 – Add a category

Explication :

Literal définit les catégories acceptées. payment_issue est maintenant ajoutée.

order_id accepte une chaîne de caractères ou None. Le champ reste obligatoire : il faut fournir une valeur, même si cette valeur est null.

extra="forbid" interdit les propriétés supplémentaires.

strict=True impose le respect des types.

Le validateur normalise les identifiants en majuscules. Le motif A suivi de trois chiffres vérifie leur format.

Pourquoi utiliser client.messages.parse() ?

Cette méthode permet de transmettre directement le modèle Pydantic comme format de sortie. Le SDK transforme le schéma pour la génération structurée et valide le résultat retourné. C'est la méthode recommandée dans la documentation Anthropic actuelle. 
Claude Platform Docs+1


Le contrôle de l'identifiant reste également effectué dans notre propre code Python : un numéro inventé par le modèle sera rejeté.

Exercise 3 – Demonstrate validation
L'objectif est de démontrer que Pydantic rejette un champ non prévu dans le schéma.
Le modèle accepte uniquement les champs category et order_id.

Le champ approved n'est pas déclaré. Il est donc rejeté.

La validation garantit la structure des données, mais ne garantit pas que la catégorie corresponde réellement au sens du message.

Exercise 4 – Where is Check absent information

Explication :

Le modèle IA réalise deux opérations d'extraction :
- Il identifie la catégorie order_status.
- Il extrait l'identifiant A104 lorsqu'il est présent.

Exercise 5 – Check conversation limits
Cet exercice montre que l'application analyse uniquement le message reçu lors de la requête actuelle.

Le deuxième message ne contient pas le problème de livraison. L'application ne dispose pas encore de mémoire conversationnelle.

Conclusion : le message complet fonctionne car il contient le problème et l'identifiant de la commande.

La mémoire conversationnelle pourra être ajoutée plus tard pour associer les messages précédents et les nouveaux messages.