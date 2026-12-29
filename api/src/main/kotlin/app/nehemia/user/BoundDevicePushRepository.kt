package app.nehemia.user

import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.isNull
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import kotlin.uuid.Uuid

class BoundDevicePushRepository {
    fun findPushTargets(personIds: Collection<Uuid>): Map<Uuid, List<BoundDevicePushTarget>> = transaction {
        (BoundDeviceTable innerJoin UserTable).selectAll()
            .where {
                (UserTable.personId inList personIds) and
                    (UserTable.status inList UserStatus.entries.filterNot { it.isBlocked }) and
                    BoundDeviceTable.revokedAt.isNull() and
                    (BoundDeviceTable.isPushAllowed eq true)
            }
            .orderBy(BoundDeviceTable.createdAt)
            .mapNotNull { row ->
                row[BoundDeviceTable.expoPushToken]?.let {
                    row[UserTable.personId].value to BoundDevicePushTarget(row[BoundDeviceTable.id].value, it)
                }
            }
            .groupBy({ it.first }, { it.second })
    }

    fun disablePush(deviceIds: Collection<Uuid>) {
        if (deviceIds.isEmpty()) return
        transaction {
            BoundDeviceTable.update({ BoundDeviceTable.id inList deviceIds }) { it[isPushAllowed] = false }
        }
    }
}
