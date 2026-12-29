@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class BoundDeviceBindingModel(val deviceId: Uuid, val deviceToken: String)
