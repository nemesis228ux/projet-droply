# Sécurité et confidentialité

## Validation des URL / SSRF

- N'accepter que les schémas explicitement autorisés, généralement HTTPS.
- Bloquer localhost, adresses privées, link-local, loopback, adresses réservées et destinations internes.
- Résoudre et revalider les adresses à chaque étape pertinente afin de réduire les risques DNS rebinding.
- Ne pas suivre aveuglément les redirections ; revalider chaque destination.
- Appliquer des délais, limites de taille et limites de redirections.
- Ne pas exposer le backend comme proxy URL générique.

L'analyse YouTube du Sprint 3 utilise HTTPS et une liste d'hôtes exacte, incluant `manifest.googlevideo.com` pour lire les manifestes de formats. Elle revalide les redirections, valide les IP publiques et épingle la connexion à l'adresse validée. Les proxys d'environnement sont désactivés et les réponses de métadonnées sont limitées à 10 Mio. Les tests automatisés simulent les réponses et ne contactent pas YouTube.

## Fichiers temporaires

- Utiliser un emplacement temporaire contrôlé.
- Générer des noms de fichiers côté serveur.
- Nettoyer les fichiers après transfert et lors des erreurs.
- Ne pas promettre la persistance : Render Free peut redémarrer ou supprimer les fichiers.
- Limiter taille, durée, mémoire et concurrence.

## Confidentialité

- Aucun historique utilisateur côté backend.
- Ne pas journaliser les URL complètes, en-têtes d'authentification ou paramètres sensibles.
- Ne pas placer de secret dans les variables `VITE_`.
- Configurer CORS avec les origines exactes de production et de développement.

## Usage autorisé

L'application doit être utilisée uniquement pour les contenus que l'utilisateur est autorisé à télécharger. Ne pas contourner les protections techniques, restrictions d'accès ou mécanismes DRM.
