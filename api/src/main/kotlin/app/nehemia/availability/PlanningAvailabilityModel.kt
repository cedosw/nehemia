@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Serializable
data class PlanningAvailabilityModel(val eventId: Uuid, val answer: AvailabilityAnswer, val comment: String?)
