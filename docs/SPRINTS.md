# Plan des sprints Droply

## Règle de travail

Un seul sprint à la fois. Copilot doit inspecter le dépôt, proposer un plan, attendre l'approbation explicite, implémenter uniquement le sprint approuvé, lancer les tests, présenter les résultats et s'arrêter. Il ne commence jamais le sprint suivant de sa propre initiative.

## Sprint 0 — Reconnaissance et préparation

- Lire l'architecture backend fournie.
- Inspecter le scaffold réel et les versions.
- Identifier les commandes d'installation, de lancement et de test.
- Vérifier le monorepo sans déplacer les dossiers existants.
- Proposer les changements minimaux et attendre validation.

Critère : plan validé et commandes locales documentées.

## Sprint 1 — Fondation frontend

- Vérifier/configurer React, Vite, TypeScript, Tailwind et shadcn/ui selon le scaffold.
- Créer la structure d'interface minimale et la navigation.
- Construire les pages Accueil, Historique et Paramètres avec données simulées.
- Responsive mobile et desktop.

Critère : interface navigable sans backend, tests/build réussis.

## Sprint 2 — API Droply et validation sécurisée des liens

- Réutiliser et vérifier l'endpoint de santé déjà présent dans le scaffold; ne pas créer de doublon.
- Définir la validation stricte et la classification locale des liens soumis; le périmètre initial reconnaît YouTube et Vimeo.
- Ne pas contacter de source externe ni récupérer de métadonnées dans ce sprint; l'intégration yt-dlp reste bloquée tant que ses requêtes, redirections et résolutions DNS ne peuvent pas être contrôlées conformément à la politique SSRF.
- Ajouter des tests ciblés de validation et de sécurité adaptés aux comportements implémentés.

Critère : contrat API aligné sur le scaffold Droply et tests de sécurité ciblés réussis. La reconnaissance locale d'un domaine ne constitue pas une analyse de contenu ni une garantie de disponibilité/téléchargement.

## Sprint 3 — Options de téléchargement

- Présenter les options réelles pour YouTube uniquement, sans lancer de téléchargement.
- Ne jamais renvoyer les URL techniques des flux au navigateur.
- Limiter l’analyse à 25 secondes, une opération concurrente par processus et 30 options.
- Refuser les vidéos de plus d'une heure et exclure les formats dont la taille estimée dépasse 100 Mo.
- Refuser les redirections hors de l'hôte autorisé et les connexions vers des IP non publiques.
- Signaler clairement les sources qui ne sont pas encore prises en charge.

Critère : endpoint d'options et UI cohérents, tests réseau simulés réussis. Le transfert du fichier reste réservé au Sprint 4.

## Sprint 4 — Transfert temporaire

- Ajouter un endpoint YouTube recevant le lien et un identifiant de format validé, jamais une URL de flux.
- Télécharger dans un dossier temporaire généré côté serveur; fusionner les pistes audio/vidéo adaptatives avec FFmpeg.
- Limiter le transfert à 100 Mo réels, une heure de contenu, 180 secondes et une opération concurrente par processus.
- Streamer le fichier au navigateur avec un nom sûr et nettoyer le temporaire en fin d'envoi ou d'échec.
- Signaler les erreurs, interruptions et limites; ne pas promettre de reprise ni de progression.

Critère : tests réseau simulés réussis et test manuel de bout en bout sur un contenu autorisé. Render Free peut interrompre un transfert; les opérations ne sont ni durables ni reprenables.

## Sprint 4.1 — Miniatures de contenu

- Ajouter une miniature YouTube facultative aux métadonnées et au contrat d'options.
- N'accepter que les URL HTTPS de l'hôte exact `i.ytimg.com`; ne pas créer de proxy générique.
- Afficher la miniature dans le panneau d'options avec un fallback lorsqu'elle est absente ou inaccessible.
- Documenter que le navigateur charge directement l'image depuis le fournisseur.

Critère : tests de validation d'hôte et de contrat réussis; l'interface reste utilisable quand la miniature est absente ou échoue.

## Sprint 5 — Historique IndexedDB

- Ajouter une couche d'accès IndexedDB.
- Enregistrer les métadonnées de chaque opération.
- Afficher, rechercher, filtrer et supprimer les entrées.
- Gérer les données locales indisponibles ou effacées.

Critère : l'historique persiste après rechargement sur le même navigateur et n'est jamais envoyé à l'API.

## Sprint 6 — PWA

- Manifest et icônes.
- Service worker / shell hors ligne.
- Installation sur navigateurs ciblés.
- Mettre uniquement le shell et ses ressources statiques en cache; exclure explicitement les API, fichiers privés, miniatures et réponses de téléchargement.

Critère : installation et navigation de base vérifiées sur appareils ciblés.

## Sprint 7 — Qualité et déploiement

- Tests frontend/backend.
- Revue sécurité, CORS, limites et logs.
- Documentation finale.
- Déploiement Vercel Hobby et Render Free.
- Test des réveils à froid et des interruptions.

Critère : déploiement de démonstration documenté et limites visibles.
