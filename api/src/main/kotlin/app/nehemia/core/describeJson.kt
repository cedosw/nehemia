@file:OptIn(ExperimentalKtorApi::class)

package app.nehemia.core

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.describe
import io.ktor.utils.io.*

inline fun <reified Response : Any> Route.describeJson(
    operationId: String,
    vararg errors: HttpStatusCode,
    description: String? = null,
): Route = describe {
    this.operationId = operationId
    description?.let { this.description = it }
    responses {
        HttpStatusCode.OK {
            schema = jsonSchema<Response>()
        }
        describeErrors(errors.toList() + badRequestWhenPathHasParameter())
    }
}

@JvmName("describeJsonWithRequestBody")
inline fun <reified Request : Any, reified Response : Any> Route.describeJson(
    operationId: String,
    vararg errors: HttpStatusCode,
    description: String? = null,
): Route = describe {
    this.operationId = operationId
    description?.let { this.description = it }
    requestBody {
        schema = jsonSchema<Request>()
    }
    responses {
        HttpStatusCode.OK {
            schema = jsonSchema<Response>()
        }
        describeErrors(errors.toList() + HttpStatusCode.BadRequest)
    }
}

fun Responses.Builder.describeErrors(errors: List<HttpStatusCode>) {
    val alwaysPossible = listOf(
        HttpStatusCode.Unauthorized,
        HttpStatusCode.Forbidden,
        HttpStatusCode.InternalServerError,
    )
    (errors + alwaysPossible).distinct().sortedBy { it.value }.forEach { error ->
        error {
            description = error.description
            ContentType.Application.ProblemJson {
                schema = jsonSchema<ProblemDetailsModel>()
            }
        }
    }
}

fun Route.badRequestWhenPathHasParameter(): List<HttpStatusCode> =
    if (toString().contains('{')) listOf(HttpStatusCode.BadRequest) else emptyList()
