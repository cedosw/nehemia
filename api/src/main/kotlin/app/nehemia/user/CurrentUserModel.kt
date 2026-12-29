package app.nehemia.user

import kotlinx.serialization.Serializable

@Serializable
data class CurrentUserModel(val mayManageUsers: Boolean)
