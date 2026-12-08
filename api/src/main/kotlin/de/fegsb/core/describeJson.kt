@file:OptIn(ExperimentalKtorApi::class)

package de.fegsb.core

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.describe
import io.ktor.utils.io.*

inline fun <reified Response : Any> Route.describeJson(operationId: String, vararg errors: HttpStatusCode): Route =
    describe {
        this.operationId = operationId
        responses {
            HttpStatusCode.OK {
                schema = jsonSchema<Response>()
            }
            describeErrors(errors)
        }
    }

@JvmName("describeJsonWithRequestBody")
inline fun <reified Request : Any, reified Response : Any> Route.describeJson(
    operationId: String,
    vararg errors: HttpStatusCode,
): Route = describe {
    this.operationId = operationId
    requestBody {
        schema = jsonSchema<Request>()
    }
    responses {
        HttpStatusCode.OK {
            schema = jsonSchema<Response>()
        }
        describeErrors(errors)
    }
}

fun Responses.Builder.describeErrors(errors: Array<out HttpStatusCode>) {
    errors.forEach { error ->
        error {
            description = error.description
            ContentType.Text.Plain()
        }
    }
}
