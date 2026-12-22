package de.fegsb.user

import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.Uuid

class BoundDevicePushRepository {
    fun findPushTargets(personId: Uuid): List<BoundDevicePushTarget> = transaction {
        (BoundDeviceTable innerJoin UserTable).selectAll()
            .where {
                (UserTable.personId eq personId) and
                    (UserTable.status inList UserStatus.entries.filterNot { it.isBlocked }) and
                    BoundDeviceTable.revokedAt.isNull() and
                    (BoundDeviceTable.isPushAllowed eq true)
            }
            .orderBy(BoundDeviceTable.createdAt)
            .mapNotNull { row ->
                row[BoundDeviceTable.expoPushToken]?.let { BoundDevicePushTarget(row[BoundDeviceTable.id].value, it) }
            }
    }

    fun disablePush(deviceId: Uuid) {
        transaction {
            BoundDeviceTable.update({ BoundDeviceTable.id eq deviceId }) { it[isPushAllowed] = false }
        }
    }
}
