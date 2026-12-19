package de.fegsb.user

import kotlinx.serialization.Serializable

@Serializable
data class PersonalLinkRevocationModel(val isRevoked: Boolean)
