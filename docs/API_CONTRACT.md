# Contrat API Droply — état du scaffold

Ce document distingue les routes réellement présentes des fonctionnalités encore à concevoir. Les futurs noms de routes et schémas doivent suivre les besoins Droply et le scaffold FastAPI réel, sans reprendre automatiquement des exemples provenant d'un autre projet.

## Principes

- API stateless.
- Le frontend conserve l'historique local.
- Les réponses suivent les enveloppes `ServiceResult` et `ApiBaseResponse` définies dans le backend.
- Les erreurs sont explicites et stables.
- Ne pas exposer de chemins de fichiers internes ni de secrets.

## Endpoints implémentés

| Méthode | Route | Comportement actuel |
|---|---|---|
| GET | `{API_PREFIX}/health` | Route existante dans `app/routers/v1/base_router.py`; renvoie actuellement `{"status": "ok"}`. |
| POST | `{API_PREFIX}/content-links/validate` | Vérifie localement une URL HTTPS et reconnaît les domaines YouTube et Vimeo. Ne contacte pas ces sites et ne récupère aucune métadonnée. |

`API_PREFIX` est le préfixe configuré dans le backend. La route de santé existante renvoie un dictionnaire simple et n'utilise pas encore l'enveloppe `ApiBaseResponse`; ce comportement est décrit tel qu'il existe et ne vaut pas décision pour les nouvelles routes.

La route de validation attend un objet JSON avec un champ `url`, limité à 2048 caractères. En cas de succès, la réponse `ApiBaseResponse` indique le domaine reconnu (`youtube` ou `vimeo`) et précise que l'analyse des métadonnées n'est pas disponible. L'URL soumise n'est pas renvoyée.

Les URL non HTTPS, mal formées, avec identifiants, port autre que 443 ou adresse IP littérale sont rejetées. Les hôtes hors de la liste YouTube/Vimeo retournent une erreur stable. La validation ne fait aucune résolution DNS ni requête réseau; elle n'est pas une analyse de contenu.

## Fonctionnalités API non encore définies

Aucune route d'analyse de métadonnées ou de transfert n'est implémentée. Ne pas traiter la reconnaissance locale d'un domaine comme une confirmation que le contenu est disponible ou téléchargeable.

Toute future intégration externe doit être conçue séparément, respecter les règles et autorisations de sa source et appliquer des contrôles SSRF aux requêtes, redirections et résolutions DNS. Les routes de transfert, statut et annulation seront conçues dans les sprints concernés, selon une stratégie compatible avec Render Free; ne pas les créer à partir d'exemples indicatifs.

## Téléchargement

Tout futur contrat de transfert devra préciser les limites de taille/durée et le comportement en cas d'interruption. Ne pas promettre une progression ou une annulation si le mécanisme technique ne les garantit pas.

Ne pas construire une file de tâches persistante nécessitant un worker ou une base de données indisponible dans le budget du MVP.
