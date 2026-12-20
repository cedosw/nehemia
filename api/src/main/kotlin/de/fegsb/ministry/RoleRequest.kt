package de.fegsb.ministry

import kotlinx.serialization.Serializable

@Serializable
data class RoleRequest(val name: String, val mandatory: Boolean = false)
