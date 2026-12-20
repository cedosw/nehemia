package de.fegsb.availability

enum class NotificationChannel {
    EMAIL,
    MANUAL,
    ;

    companion object {
        fun of(emailAddress: String?, personalLinkUrl: String?): NotificationChannel =
            if (!emailAddress.isNullOrBlank() && personalLinkUrl != null) EMAIL else MANUAL
    }
}
