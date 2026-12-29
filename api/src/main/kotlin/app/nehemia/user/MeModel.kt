package app.nehemia.user

import kotlinx.serialization.Serializable

@Serializable
data class MeModel(val firstName: String, val lastName: String)
