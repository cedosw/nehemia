package app.nehemia.user

import kotlinx.serialization.Serializable

@Serializable
data class BoundDevicePushRequest(val expoPushToken: String?, val isPushAllowed: Boolean)
