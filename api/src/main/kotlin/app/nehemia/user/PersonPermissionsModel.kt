@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class PersonPermissionsModel(
    val managesNehemia: Boolean,
    val plannableMinistryIds: List<Uuid>,
    val isAdminBySetup: Boolean,
    val isOwnUser: Boolean,
    val user: UserModel?,
)
