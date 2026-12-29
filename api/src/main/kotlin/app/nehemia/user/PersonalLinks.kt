package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/personal-link")
class PersonalLinks(val personId: Uuid)
