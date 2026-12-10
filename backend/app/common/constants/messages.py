class Messages:
    INTERNAL_SERVER_ERROR = "Une erreur interne du serveur. Veuillez réessayer."
    NOT_FOUND = "Ressource non trouvée."
    UNAUTHORIZED = "Non autorisé."
    FORBIDDEN = "Accès interdit."
    BAD_REQUEST = "Requête invalide."
    VALIDATION_ERROR = "Erreur de validation des données."
    INVALID_CONTENT_LINK = "Le lien fourni n'est pas valide ou ne peut pas être traité."
    UNSUPPORTED_CONTENT_SOURCE = "Cette source de contenu n'est pas prise en charge."
    CONTENT_LINK_RECOGNIZED = (
        "Domaine reconnu. L'analyse des métadonnées n'est pas encore disponible."
    )
    CONTENT_OPTIONS_UNAVAILABLE = (
        "Les options de cette vidéo sont momentanément indisponibles."
    )
    CONTENT_OPTIONS_TOO_LONG = (
        "La durée de cette vidéo dépasse la limite de traitement."
    )
    CONTENT_OPTIONS_TOO_LARGE = (
        "Aucun format estimé ne respecte la limite de taille de 100 Mo."
    )
    CONTENT_OPTIONS_BUSY = (
        "L'analyse est déjà occupée. Réessayez dans quelques instants."
    )
    CONTENT_OPTIONS_TIMEOUT = (
        "L'analyse a dépassé le délai autorisé. Réessayez plus tard."
    )
    CONTENT_DOWNLOAD_UNAVAILABLE = (
        "Le téléchargement de cette option est momentanément indisponible."
    )
    CONTENT_DOWNLOAD_FORMAT_UNAVAILABLE = (
        "Le format choisi n'est plus disponible. Relancez l'analyse des options."
    )
    CONTENT_DOWNLOAD_TOO_LARGE = (
        "Le fichier obtenu dépasse la limite de transfert de 100 Mo."
    )
    CONTENT_DOWNLOAD_BUSY = (
        "Un téléchargement est déjà en cours. Réessayez dans quelques instants."
    )
    CONTENT_DOWNLOAD_TIMEOUT = (
        "Le téléchargement a dépassé le délai autorisé et a été interrompu."
    )
    CONTENT_DOWNLOAD_FFMPEG_UNAVAILABLE = (
        "Le service de fusion audio et vidéo est indisponible."
    )
