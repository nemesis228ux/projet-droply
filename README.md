# Droply

Droply est une application web progressive (PWA) permettant d'analyser des liens et de télécharger des contenus lorsque leur téléchargement est autorisé par les droits applicables et les conditions de la source.

## Architecture

- `frontend/` : React, Vite, TypeScript, Tailwind CSS et shadcn/ui.
- `backend/` : API FastAPI, organisée selon `architecture.md`.
- `docs/` : spécifications produit, contrat API, sécurité, design, déploiement et sprints.
- Historique : IndexedDB, dans le navigateur de l'utilisateur. Aucun historique utilisateur n'est stocké sur le backend.

Le backend doit respecter l'architecture existante. Ne déplacez pas et ne renommez pas les dossiers déjà présents sans décision explicite.

## Prérequis

- Git
- Node.js LTS et npm
- Python dans une version compatible avec le scaffold backend
- Un navigateur moderne

## Démarrage local

### Backend

Consultez `backend/README.md` et le fichier `backend/architecture.md` (ou le document d'architecture fourni dans le scaffold) avant de lancer l'API.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Les scripts disponibles dépendent du `package.json` du scaffold.

## Configuration

Copiez les fichiers `.env.example` vers les fichiers locaux appropriés, puis renseignez les valeurs nécessaires. Ne commitez jamais les fichiers `.env`.

## Documentation

- [Spécification produit](docs/PRODUCT_SPEC.md)
- [Contrat API](docs/API_CONTRACT.md)
- [Système de design](docs/DESIGN_SYSTEM.md)
- [Sécurité](docs/SECURITY.md)
- [Déploiement gratuit](docs/DEPLOYMENT.md)
- [Plan des sprints](docs/SPRINTS.md)

## Limites de la version gratuite

Le déploiement cible Vercel Hobby pour le frontend et Render Free pour l'API. Render Free peut mettre le service en veille et son système de fichiers est éphémère. Les traitements en cours peuvent être interrompus. Droply est donc conçu pour un MVP étudiant/démonstration, avec des limites de taille, de durée et de concurrence.

Aucun service payant, stockage permanent serveur ou base de données distante n'est requis pour le MVP.
