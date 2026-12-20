@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.availability

import de.fegsb.person.PersonPauseModel
import de.fegsb.person.PersonRoleModel
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class PlanningPersonModel(
    val id: Uuid,
    val firstName: String,
    val lastName: String,
    val pause: PersonPauseModel?,
    val roles: List<PersonRoleModel>,
    val availabilities: List<PlanningAvailabilityModel>,
    val generalComment: String?,
    val assignmentCount: Int,
    val responseStatus: AvailabilityResponseStatus,
    val channel: NotificationChannel,
)
