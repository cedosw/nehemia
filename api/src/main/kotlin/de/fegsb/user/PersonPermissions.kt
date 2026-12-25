@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.user

import io.ktor.resources.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/permissions")
class PersonPermissions(val personId: Uuid)
