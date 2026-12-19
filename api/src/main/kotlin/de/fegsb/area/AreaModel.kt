package de.fegsb.area

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Serializable
data class AreaModel(val id: Uuid, val name: String, val createdAt: LocalDateTime, val updatedAt: LocalDateTime)
