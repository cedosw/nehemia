package app.nehemia.user

import kotlinx.serialization.Serializable

@Serializable
data class PersonalLinkRevocationModel(val isRevoked: Boolean)
