package app.nehemia.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
@SerialName("ProblemDetails")
data class ProblemDetailsModel(
    val type: String,
    val title: String,
    val status: Int,
    val detail: String,
    val code: ProblemCode,
)
