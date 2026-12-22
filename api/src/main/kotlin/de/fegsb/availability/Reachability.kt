package de.fegsb.availability

import de.fegsb.user.BoundDevicePushTarget

sealed interface Reachability {
    val channel: NotificationChannel

    data class Push(val targets: List<BoundDevicePushTarget>, val mailFallback: Email?) : Reachability {
        override val channel = NotificationChannel.PUSH
    }

    data class Email(val emailAddress: String, val personalLinkUrl: String) : Reachability {
        override val channel = NotificationChannel.EMAIL
    }

    data object Manual : Reachability {
        override val channel = NotificationChannel.MANUAL
    }

    fun withoutPush(): Reachability = if (this is Push) mailFallback ?: Manual else this
}
