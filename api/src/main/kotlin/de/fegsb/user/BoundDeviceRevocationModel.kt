package de.fegsb.user

import kotlinx.serialization.Serializable

@Serializable
data class BoundDeviceRevocationModel(val isRevoked: Boolean)
