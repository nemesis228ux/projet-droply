# Design system Droply

## Direction visuelle

Interface claire, moderne, minimale, légèrement futuriste et mobile-first.

- Fond clair : `#F8FAFC`
- Texte principal : `#111827`
- Accent indigo : `#2366f1`
- Accent cyan : `#06B6D4`
- Succès : `#10B981`
- Typographie : Inter ou Geist
- Rayons : environ 10 à 14 px
- Icônes : Lucide

Prévoir un thème sombre cohérent. Utiliser shadcn/ui pour les composants structurants et éviter de multiplier les styles personnalisés.

## Navigation MVP

- Accueil
- Historique
- Paramètres

## États indispensables

- Initial / vide
- Chargement
- Succès
- Erreur récupérable
- Source non prise en charge
- Limite gratuite atteinte
- Historique vide
- Historique local indisponible

L'interface doit expliquer les limites de stockage local et le fait que l'historique ne suit pas l'utilisateur sur un autre appareil.
