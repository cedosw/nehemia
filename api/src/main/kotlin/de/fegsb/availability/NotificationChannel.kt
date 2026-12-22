package de.fegsb.availability

enum class NotificationChannel {
    PUSH,
    EMAIL,
    MANUAL,
    ;

    companion object {
        fun of(emailAddress: String?, personalLinkUrl: String?, hasPushDevice: Boolean): NotificationChannel = when {
            hasPushDevice -> PUSH
            !emailAddress.isNullOrBlank() && personalLinkUrl != null -> EMAIL
            else -> MANUAL
        }
    }
}
