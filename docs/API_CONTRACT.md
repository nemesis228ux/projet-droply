# Contrat API — première version

Ce document décrit les intentions fonctionnelles. Les chemins et schémas définitifs doivent être alignés sur le scaffold FastAPI et son architecture existante avant implémentation.

## Principes

- API stateless.
- Le frontend conserve l'historique local.
- Les réponses suivent les enveloppes `ServiceResult` et `ApiBaseResponse` définies dans le backend.
- Les erreurs sont explicites et stables.
- Ne pas exposer de chemins de fichiers internes ni de secrets.

## Endpoints envisagés

| Méthode | Route indicative | Rôle |
|---|---|---|
| GET | `/health` | Vérifier que l'API répond |
| POST | `/analyze` | Valider et analyser une URL autorisée |
| POST | `/downloads` | Démarrer un traitement borné ou obtenir le flux |
| GET | `/downloads/{id}/status` | Statut si le modèle de traitement retenu le permet |
| DELETE | `/downloads/{id}` | Annuler/nettoyer si supporté |

Ces routes sont indicatives et ne doivent pas être ajoutées en bloc sans revue du contrat et des limites Render Free.

## Téléchargement

Le contrat doit préciser la stratégie de transfert, les limites de taille/durée et le comportement en cas d'interruption. Ne pas promettre une progression ou une annulation si le mécanisme technique ne les garantit pas.

Ne pas construire une file de tâches persistante nécessitant un worker ou une base de données indisponible dans le budget du MVP.
