package app.nehemia.user

import kotlinx.serialization.Serializable
import kotlin.time.Instant
import kotlin.uuid.Uuid

@Serializable
data class SecondFactorModel(val id: Uuid, val label: String?, val createdAt: Instant)
