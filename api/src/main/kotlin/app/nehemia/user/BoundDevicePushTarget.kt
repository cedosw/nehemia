package app.nehemia.user

import kotlin.uuid.Uuid

data class BoundDevicePushTarget(val deviceId: Uuid, val expoPushToken: String)
