package app.nehemia.user

import kotlinx.serialization.Serializable

@Serializable
data class BoundDeviceRevocationModel(val isRevoked: Boolean)
