@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/personal-link")
class PersonalLinkReplacement(val personId: Uuid, val signOutDevices: Boolean = false)
