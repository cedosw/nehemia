package de.fegsb.user

import kotlinx.serialization.Serializable

@Serializable
data class AccountModel(val mayManageUsers: Boolean)
