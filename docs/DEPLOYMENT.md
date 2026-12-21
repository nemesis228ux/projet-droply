# Déploiement gratuit — Vercel Hobby + Render Free

Ce guide vise un MVP étudiant/démonstration. Vérifier les conditions, quotas et fonctionnalités des offres au moment du déploiement : les offres peuvent évoluer.

## Architecture de déploiement

- Frontend Vite statique sur Vercel Hobby.
- API FastAPI sur un service Web Render Free.
- Historique exclusivement dans IndexedDB côté navigateur.
- Aucun PostgreSQL, disque persistant, worker payant ou stockage cloud n'est requis.

## Vercel

1. Importer le dépôt Git et définir `frontend/` comme Root Directory.
2. Garder la détection Vite de Vercel ou définir `npm run build` et `dist`.
3. Déployer une première fois pour obtenir l'origine HTTPS exacte du frontend.
4. Définir `VITE_API_BASE_URL` sur l'URL HTTPS du backend, avec le préfixe API
   complet, par exemple `https://<service>.onrender.com/api/v1`, puis redéployer.
5. Le fichier `frontend/vercel.json` désactive le cache CDN/navigateur pour
   `service-worker.js` et `manifest.webmanifest`, afin que les mises à jour PWA
   soient vérifiées au prochain chargement.
6. Vérifier que le dépôt et l'usage respectent les conditions de Vercel Hobby.
7. Vérifier installation et shell hors ligne après un premier chargement
   connecté; l'analyse et le téléchargement restent en ligne.

Aucun secret ne doit être préfixé par `VITE_`.

## Render

1. Créer le Web Service depuis le Blueprint `render.yaml` à la racine du dépôt;
   le service utilise `backend/` comme Root Directory et le plan `free`.
2. Le Blueprint épingle Python `3.13.15` avec `PYTHON_VERSION`, installe
   `backend/requirements.txt` et démarre par
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. À la demande du Blueprint, saisir `CORS_ORIGINS` comme origine HTTPS exacte
   du frontend, sans chemin ni barre oblique finale.
4. Le health check configuré est `/api/v1/health` (le préfixe `/api/v1` est
   inclus).
5. Conserver `imageio-ffmpeg` dans les dépendances backend : sa wheel fournit
   le binaire FFmpeg utilisé pour fusionner les pistes audio/vidéo. Vérifier
   que la wheel Linux compatible est disponible lors du build Render.

## Limites importantes de Render Free

- Le service peut s'endormir après inactivité et présenter un délai de réveil.
- Le système de fichiers local est éphémère ; les fichiers peuvent disparaître au redémarrage, au redéploiement ou à la mise en veille.
- Un traitement en cours peut être interrompu.
- Ne pas y stocker l'historique utilisateur ni une base de données locale persistante.
- Ne pas supposer qu'un worker, un disque persistant ou une file de tâches durable est gratuit.

Concevoir le MVP avec des traitements courts et bornés, une faible concurrence, des limites de taille et un message clair en cas d'indisponibilité.

## Vérifications avant mise en ligne

- HTTPS sur frontend et backend.
- CORS limité à l'origine frontend exacte, aux méthodes `GET`/`POST` et à
  l'en-tête `Content-Type`; aucun credential n'est autorisé.
- Secrets configurés dans Render, jamais commités.
- Limites de taille/durée activées.
- Le binaire FFmpeg est disponible dans l'environnement de build et d'exécution.
- Nettoyage des fichiers temporaires testé.
- Historique vérifié dans plusieurs navigateurs et après rechargement.
- Installation PWA et navigation du shell hors ligne vérifiées sur les
  navigateurs/appareils ciblés. L'analyse et le téléchargement restent en ligne.
- Aucune donnée d'historique envoyée à l'API.
- Tester le comportement après redémarrage du service.
- Le quota par IP est différé : vérifier d'abord quelle adresse client fiable
  l'application reçoit derrière Render. Ne pas faire confiance directement à
  `X-Forwarded-For`; la limite actuelle est une opération simultanée par
  processus.

## Sources officielles à vérifier

- Vercel Hobby : https://vercel.com/docs/plans/hobby
- Vercel limites : https://vercel.com/docs/limits
- Render Free : https://render.com/docs/free
- Render disques persistants : https://render.com/docs/disks
- Render Blueprint : https://render.com/docs/blueprint-spec
- Render version Python : https://render.com/docs/python-version
- Vercel configuration : https://vercel.com/docs/project-configuration/vercel-json
