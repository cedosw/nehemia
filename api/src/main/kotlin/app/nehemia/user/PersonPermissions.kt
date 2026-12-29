@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/permissions")
class PersonPermissions(val personId: Uuid)
