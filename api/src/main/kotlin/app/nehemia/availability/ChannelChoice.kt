package app.nehemia.availability

import app.nehemia.user.BoundDevicePushTarget

sealed interface ChannelChoice {
    val channel: NotificationChannel

    data class Push(val targets: List<BoundDevicePushTarget>) : ChannelChoice {
        override val channel = NotificationChannel.PUSH
    }

    data class Email(val contact: EmailContact) : ChannelChoice {
        override val channel = NotificationChannel.EMAIL
    }

    data object Manual : ChannelChoice {
        override val channel = NotificationChannel.MANUAL
    }
}

fun chooseChannel(reachability: Reachability, pushAllowed: Boolean): ChannelChoice = when {
    pushAllowed && reachability.pushTargets.isNotEmpty() -> ChannelChoice.Push(reachability.pushTargets)
    reachability.emailContact != null -> ChannelChoice.Email(reachability.emailContact)
    else -> ChannelChoice.Manual
}
