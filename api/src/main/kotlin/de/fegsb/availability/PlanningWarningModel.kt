@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.availability

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class PlanningWarningModel(
    val type: PlanningWarningType,
    val eventId: Uuid,
    val roleId: Uuid,
    val personId: Uuid? = null,
)
