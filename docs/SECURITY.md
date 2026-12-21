# Sécurité et confidentialité

## Validation des URL / SSRF

- N'accepter que les schémas explicitement autorisés, généralement HTTPS.
- Bloquer localhost, adresses privées, link-local, loopback, adresses réservées et destinations internes.
- Résoudre et revalider les adresses à chaque étape pertinente afin de réduire les risques DNS rebinding.
- Ne pas suivre aveuglément les redirections ; revalider chaque destination.
- Appliquer des délais, limites de taille et limites de redirections.
- Ne pas exposer le backend comme proxy URL générique.

L'analyse et le transfert YouTube utilisent HTTPS, revalident chaque redirection, vérifient les IP publiques et épinglent la connexion à l'adresse validée. Les requêtes média peuvent viser des sous-domaines de `googlevideo.com`; l'hôte `www.google.com` est autorisé exactement, sans wildcard sur `google.com`. Aucun hôte arbitraire soumis par l'utilisateur n'est accepté. Les proxys d'environnement sont désactivés et les réponses de métadonnées restent limitées à 10 Mio.

Les miniatures affichées proviennent uniquement d'URL HTTPS de l'hôte exact `i.ytimg.com`, validées côté backend et revalidées côté frontend. Le navigateur contacte cet hôte directement pour charger l'image; l'en-tête référent est désactivé. Une URL de miniature approuvée peut être conservée dans l'historique IndexedDB local, mais n'est jamais envoyée au backend. L'historique peut aussi conserver une URL YouTube canonique, limitée à l'identifiant de la vidéo et sans paramètres de suivi; elle reste locale jusqu'à une action explicite de réanalyse ou de téléchargement. Aucun de ces liens n'est utilisé comme destination de requête arbitraire par le backend.

Le transfert reçoit uniquement le lien de contenu et un identifiant de format, jamais une URL de flux. Le backend revalide ce format, limite la taille réelle à 100 Mo, le temps à 180 secondes et la concurrence à une opération par processus. Les fichiers sont temporaires et nettoyés après l'envoi ou l'échec. Le frontend ne met pas en cache les réponses binaires. N'utiliser que des contenus autorisés; aucun DRM ni contrôle d'accès n'est contourné.

Le service worker ne met en cache que la coquille statique de l'application et ses ressources locales `/assets/`. Il ignore les requêtes non-GET, celles avec un en-tête Range et les origines différentes; les routes API et les fichiers privés ou téléchargés ne sont jamais mis en cache. Hors ligne, une navigation reçoit uniquement la page applicative déjà mise en cache; l'analyse et les téléchargements restent indisponibles.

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
- CORS n'autorise que les méthodes et en-têtes nécessaires, sans credentials.
- Les erreurs d'analyse consignent uniquement un code de diagnostic validé,
  jamais le message brut du fournisseur ni l'URL soumise. Pour un hôte refusé,
  ce code peut contenir le nom d'hôte normalisé après validation syntaxique.
  Les erreurs yt-dlp sont réduites à des catégories fixes ou à un statut HTTP.
  Le schéma, le chemin, la requête et les paramètres ne sont jamais journalisés.

## Limitation des requêtes

Les analyses et téléchargements sont limités à une opération simultanée par
processus. Aucun quota par adresse IP n'est encore appliqué. Ne pas utiliser
`X-Forwarded-For` comme identité client avant d'avoir vérifié et configuré le
proxy de confiance qui fournit cet en-tête. Tout futur quota en mémoire sera
local au processus et ne sera pas partagé entre instances Render.

## Usage autorisé

L'application doit être utilisée uniquement pour les contenus que l'utilisateur est autorisé à télécharger. Ne pas contourner les protections techniques, restrictions d'accès ou mécanismes DRM.
