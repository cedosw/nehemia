package app.nehemia.user

import kotlinx.serialization.Serializable
import kotlin.time.Instant

@Serializable
data class SecondFactorModel(val id: String, val label: String?, val createdAt: Instant)
