# Déploiement gratuit — Vercel Hobby + Render Free

Ce guide vise un MVP étudiant/démonstration. Vérifier les conditions, quotas et fonctionnalités des offres au moment du déploiement : les offres peuvent évoluer.

## Architecture de déploiement

- Frontend Vite statique sur Vercel Hobby.
- API FastAPI sur un service Web Render Free.
- Historique exclusivement dans IndexedDB côté navigateur.
- Aucun PostgreSQL, disque persistant, worker payant ou stockage cloud n'est requis.

## Vercel

1. Importer le dépôt Git.
2. Définir `frontend/` comme Root Directory.
3. Utiliser la commande de build définie par le projet, généralement `npm run build`.
4. Définir le répertoire de sortie Vite, généralement `dist`.
5. Définir `VITE_API_BASE_URL` avec l'URL HTTPS publique du backend Render.
6. Configurer le fallback SPA si le routage client l'exige.
7. Vérifier que le dépôt et l'usage respectent les conditions de Vercel Hobby.
8. Servir `manifest.webmanifest`, `service-worker.js` et les icônes à la racine
   du domaine en HTTPS; vérifier l'installation et le shell hors ligne après
   un premier chargement connecté. Un nouveau déploiement met à jour le cache
   du shell avec la version suivante du service worker.

Aucun secret ne doit être préfixé par `VITE_`.

## Render

1. Créer un Web Service gratuit relié au dépôt.
2. Définir `backend/` comme Root Directory si le dépôt est un monorepo.
3. Configurer la commande d'installation selon le gestionnaire de dépendances du scaffold.
4. Configurer la commande de démarrage en vérifiant le vrai module FastAPI. Exemple à adapter : `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
5. Ajouter les variables d'environnement backend.
6. Configurer les origines CORS exactes du frontend.
7. Vérifier `/health` après déploiement.
8. Conserver `imageio-ffmpeg` dans les dépendances backend : sa wheel fournit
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
- CORS limité aux domaines nécessaires.
- Secrets configurés dans Render, jamais commités.
- Limites de taille/durée activées.
- Le binaire FFmpeg est disponible dans l'environnement de build et d'exécution.
- Nettoyage des fichiers temporaires testé.
- Historique vérifié dans plusieurs navigateurs et après rechargement.
- Installation PWA et navigation du shell hors ligne vérifiées sur les
  navigateurs/appareils ciblés. L'analyse et le téléchargement restent en ligne.
- Aucune donnée d'historique envoyée à l'API.
- Tester le comportement après redémarrage du service.
- Rate limiting sur les routes importantes

## Sources officielles à vérifier

- Vercel Hobby : https://vercel.com/docs/plans/hobby
- Vercel limites : https://vercel.com/docs/limits
- Render Free : https://render.com/docs/free
- Render disques persistants : https://render.com/docs/disks
