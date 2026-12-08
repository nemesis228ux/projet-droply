# Contrat API Droply — état du scaffold

Ce document distingue les routes réellement présentes des fonctionnalités encore à concevoir. Les futurs noms de routes et schémas doivent suivre les besoins Droply et le scaffold FastAPI réel, sans reprendre automatiquement des exemples provenant d'un autre projet.

## Principes

- API stateless.
- Le frontend conserve l'historique local.
- Les réponses suivent les enveloppes `ServiceResult` et `ApiBaseResponse` définies dans le backend.
- Les erreurs sont explicites et stables.
- Ne pas exposer de chemins de fichiers internes ni de secrets.

## Endpoint actuellement implémenté

| Méthode | Route | Comportement actuel |
|---|---|---|
| GET | `{API_PREFIX}/health` | Route existante dans `app/routers/v1/base_router.py`; renvoie actuellement `{"status": "ok"}`. |

`API_PREFIX` est le préfixe configuré dans le backend. La route de santé existante renvoie un dictionnaire simple et n'utilise pas encore l'enveloppe `ApiBaseResponse`; ce comportement est décrit tel qu'il existe et ne vaut pas décision pour les nouvelles routes.

## Fonctionnalités API non encore définies

Aucune route d'analyse de contenu ou de transfert n'est actuellement implémentée. Aucun fournisseur ni domaine de contenu pris en charge n'est encore défini dans le code ou la documentation du produit.

Le nom, le chemin et les schémas de toute future route d'inspection seront décidés après définition des sources autorisées et des informations que Droply doit retourner. Tant que ces sources ne sont pas choisies, l'API ne doit effectuer aucune requête externe liée à une URL utilisateur.

Les routes de transfert, statut et annulation ne sont pas définies par le scaffold. Elles seront conçues dans les sprints concernés, après choix d'une stratégie compatible avec Render Free; ne pas les créer à partir d'exemples indicatifs.

## Téléchargement

Tout futur contrat de transfert devra préciser les limites de taille/durée et le comportement en cas d'interruption. Ne pas promettre une progression ou une annulation si le mécanisme technique ne les garantit pas.

Ne pas construire une file de tâches persistante nécessitant un worker ou une base de données indisponible dans le budget du MVP.
