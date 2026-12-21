package de.fegsb.user

import kotlinx.serialization.Serializable

@Serializable
data class CurrentUserModel(val mayManageUsers: Boolean)
