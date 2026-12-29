@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.user

import io.ktor.resources.*
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/account-access")
class PersonAccountAccess(val personId: Uuid) {
    @Resource("temporary-password")
    class TemporaryPassword(val parent: PersonAccountAccess)
}
