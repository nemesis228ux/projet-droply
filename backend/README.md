# Backend Droply

## Règle prioritaire

Avant toute modification, lire le document `architecture.md` et `backend-conventions.md` fourni avec le scaffold et inspecter le code existant. Ce README complète cette architecture ; il ne la remplace pas.

Le backend suit le flux défini par le projet :

HTTP router → request schema → service → heuristique pure ou intégration externe → `ServiceResult` → `ApiBaseResponse`.

Respecter les dossiers déjà présents, notamment `routers/`, `schemas/`, `services/`, `common/`, `integrations/`, `repositories/`, `core/` et `settings/` lorsqu'ils existent.

## Responsabilités

- Valider les requêtes et les URL avant tout traitement.
- Isoler les fournisseurs externes dans `integrations/`.
- Ne pas conserver l'historique utilisateur.
- Ne pas dépendre d'une base PostgreSQL ou SQLite côté serveur pour le MVP.
- Traiter les fichiers dans un espace temporaire et les supprimer dès que possible.
- Ne jamais journaliser les URL complètes si elles peuvent contenir des jetons ou des données sensibles.

## Exécution locale

Les commandes exactes dépendent du scaffold. Après inspection, documenter ici la commande correspondant au module FastAPI réel. Exemple courant, à adapter :

```bash
uvicorn app.main:app --reload
```

Ne pas copier cet exemple sans vérifier le vrai point d'entrée.

## Tests

Utiliser les outils et conventions déjà présents dans le projet. Lancer les tests ciblés puis la suite pertinente avant de déclarer un sprint terminé.

## Configuration

Voir `.env.example`. Les secrets sont uniquement configurés côté backend, jamais dans les variables publiques du frontend.
