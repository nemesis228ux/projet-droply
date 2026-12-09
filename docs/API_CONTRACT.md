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
| POST | `{API_PREFIX}/content-links/options` | Analyse les options d'une vidéo YouTube avec yt-dlp. Ne télécharge pas le média et ne renvoie aucune URL de flux. |

`API_PREFIX` est le préfixe configuré dans le backend. La route de santé existante renvoie un dictionnaire simple et n'utilise pas encore l'enveloppe `ApiBaseResponse`; ce comportement est décrit tel qu'il existe et ne vaut pas décision pour les nouvelles routes.

La route de validation attend un objet JSON avec un champ `url`, limité à 2048 caractères. En cas de succès, la réponse `ApiBaseResponse` indique le domaine reconnu (`youtube` ou `vimeo`) et précise que l'analyse des métadonnées n'est pas disponible. L'URL soumise n'est pas renvoyée.

Les URL non HTTPS, mal formées, avec identifiants, port autre que 443 ou adresse IP littérale sont rejetées. Les hôtes hors de la liste YouTube/Vimeo retournent une erreur stable. La validation ne fait aucune résolution DNS ni requête réseau; elle n'est pas une analyse de contenu.

## Options de contenu

La route d'options reçoit le même objet JSON que la route de validation. Elle prend actuellement en charge YouTube uniquement; Vimeo reste reconnu par la validation, mais n'est pas analysé. Une réussite renvoie `source`, `title`, `duration_seconds`, `max_estimated_size_bytes` et une liste `formats`. Les formats partageant extension, résolution et présence audio/vidéo sont regroupés; la variante ayant la plus grande taille estimée est conservée (la première en cas d'égalité). Chaque format expose seulement son identifiant, son extension, sa résolution, une estimation facultative de taille et la présence vidéo/audio. Les URL de flux, réponses brutes et données d'authentification du fournisseur ne sont jamais renvoyées.

Les limites actuelles d'analyse sont de 25 secondes, une opération concurrente par processus, 30 formats groupés au maximum, une durée de vidéo d'une heure et une taille estimée de 100 Mo par option. Les réponses de métadonnées sont limitées à 10 Mio. L'analyse utilise HTTPS, une liste exacte d'hôtes autorisés incluant `manifest.googlevideo.com` pour lire les manifestes, une validation à chaque redirection et une connexion épinglée à une adresse IP publique. Un délai dépassé ou une source indisponible renvoie une erreur stable.

Les options ne constituent pas une autorisation de téléchargement. Utiliser uniquement des contenus dont le téléchargement est permis par les droits applicables et les conditions de la source.

La route renvoie `400` pour une source non prise en charge, `413` lorsque les limites de durée/taille sont dépassées, `502` si la source ne fournit pas d'options, `503` si l'analyse est déjà occupée et `504` en cas de délai dépassé.

## Téléchargement

La route de transfert n'est pas encore implémentée; elle relève du Sprint 4. Le contrat devra préciser les limites de taille/durée et le comportement en cas d'interruption. Ne pas promettre une progression ou une annulation si le mécanisme technique ne les garantit pas.

Ne pas construire une file de tâches persistante nécessitant un worker ou une base de données indisponible dans le budget du MVP.
