package de.fegsb.user

import kotlinx.serialization.Serializable

@Serializable
data class BoundDeviceBindRequest(val name: String)
