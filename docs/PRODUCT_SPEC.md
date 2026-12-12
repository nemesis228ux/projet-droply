# Droply — Spécification produit

## Objectif MVP

Créer une application web responsive et installable permettant à l'utilisateur de soumettre une URL, d'analyser les options disponibles pour les sources autorisées, puis de récupérer un fichier lorsque l'opération est permise.

## Utilisateurs

MVP en mode invité. Aucun compte ni synchronisation cloud n'est nécessaire.

## Fonctionnalités

1. Accueil avec champ URL et validation.
2. Analyse d'une URL et présentation des informations disponibles.
3. Choix des formats/options réellement supportés par la source.
4. Traitement et transfert du fichier avec états de progression lorsque techniquement disponibles.
5. Page Historique accessible depuis la navigation.
6. Historique local IndexedDB, avec recherche/filtre/suppression.
7. PWA installable et shell de navigation disponible hors ligne.

## Historique

L'historique enregistre uniquement les téléchargements terminés avec succès. Il conserve le titre, le domaine source, le format, la date, l'URL de miniature HTTPS approuvée de `i.ytimg.com` si elle est disponible, et une URL YouTube canonique sans paramètres de suivi pour relancer l'analyse. L'URL brute et le fichier vidéo ne sont jamais conservés. Ces données restent dans IndexedDB sur le navigateur et l'appareil qui les a créées; le lien n'est transmis à l'API que lorsque l'utilisateur demande une nouvelle analyse ou un téléchargement. Rien n'est synchronisé.

## Hors périmètre du MVP

- Comptes et authentification.
- Synchronisation entre appareils.
- Historique cloud.
- Stockage permanent des fichiers côté serveur.
- Promesse de compatibilité avec toutes les plateformes.
- Téléchargements illimités ou haute concurrence.

## Contraintes

Ne prendre en charge que les sources et usages autorisés. La disponibilité des formats, la taille maximale et les délais dépendent des capacités du service gratuit et des sources.
