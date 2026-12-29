package app.nehemia.person

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class PersonRoleMinistryModel(val id: Uuid, val name: String)
