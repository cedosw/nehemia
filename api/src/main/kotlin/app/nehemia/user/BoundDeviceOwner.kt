@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

data class BoundDeviceOwner(val deviceId: Uuid, val user: UserModel)
