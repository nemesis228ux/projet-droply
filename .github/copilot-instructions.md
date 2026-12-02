# Instructions GitHub Copilot — Droply

## Avant toute modification

1. Lire ce fichier.
2. Lire le document `architecture.md` du backend fourni par le propriétaire du projet.
3. Inspecter les fichiers et conventions réellement présents.
4. Ne pas supposer que les exemples de documentation correspondent exactement au scaffold.
5. Signaler toute contradiction avant de modifier le code.

## Travail par sprint — règle obligatoire

- Ne jamais générer l'application entière en une seule fois.
- Travailler uniquement sur le sprint explicitement demandé.
- Commencer par résumer le périmètre et proposer un plan de fichiers.
- Attendre l'approbation explicite de l'utilisateur avant d'écrire/modifier le code.
- Après implémentation, lancer les tests et le build pertinents.
- Résumer les fichiers modifiés, les tests, les résultats, les limites et les risques.
- S'arrêter et attendre la validation manuelle. Ne jamais démarrer le sprint suivant automatiquement.

## Architecture backend

Respecter strictement l'architecture existante et ses conventions. Le flux prévu est :

HTTP router → request schema → service → pure heuristic or external integration → ServiceResult → ApiBaseResponse.

Conserver les responsabilités des dossiers existants. Ne pas déplacer/renommer les modules sans approbation. Les intégrations externes restent isolées dans les modules prévus par l'architecture.

## Décisions produit non négociables pour le MVP

- Frontend : React + Vite + TypeScript + Tailwind + shadcn/ui.
- Backend : FastAPI.
- Déploiement cible : Vercel Hobby + Render Free, sans service payant obligatoire.
- Mode invité, sans authentification pour le MVP.
- Historique local dans IndexedDB.
- Ne jamais envoyer l'historique local au backend.
- Aucun PostgreSQL, SQLite serveur, disque persistant ou stockage cloud requis.
- Les fichiers de téléchargement côté serveur sont temporaires.
- La PWA peut mettre en cache le shell applicatif, pas les fichiers privés ou flux de téléchargement.

## Contraintes du plan gratuit

Render Free peut s'endormir, redémarrer et perdre ses fichiers locaux. Les traitements peuvent être interrompus. Concevoir des opérations bornées, une faible concurrence et des limites explicites. Ne pas concevoir une file de tâches durable dépendant d'un worker ou d'un stockage persistant non disponible.

Ne jamais affirmer qu'une fonctionnalité est fiable si les limites de l'offre gratuite ne le permettent pas. Proposer une simplification compatible avec le budget zéro.

## Sécurité

- Traiter toutes les URL utilisateur comme non fiables.
- Prévenir SSRF, y compris redirections et résolutions DNS.
- Ne pas transformer l'API en proxy URL générique.
- Limiter taille, durée, redirections, concurrence et consommation mémoire.
- Nettoyer les fichiers temporaires.
- Ne pas journaliser de secrets ou URL sensibles.
- Aucun secret dans le frontend ou dans une variable `VITE_`.
- Respecter les droits d'auteur, DRM et conditions des plateformes.

## Qualité

- Ajouter/adapter des tests pour chaque comportement.
- Ne pas supprimer ou affaiblir des tests existants pour faire passer un build.
- Ne pas ajouter de dépendance sans expliquer sa nécessité.
- Préférer les changements minimaux, typés, lisibles et cohérents avec le projet.
- Ne pas inventer de commandes, modules, routes ou variables : inspecter le dépôt.
