package app.nehemia.notification

import app.nehemia.user.BoundDevicePushRepository
import app.nehemia.user.BoundDevicePushTarget
import kotlin.time.Clock
import kotlin.uuid.Uuid

class PushDeliveryRecorder(
    private val boundDevicePushRepository: BoundDevicePushRepository,
    private val pushTicketRepository: PushTicketRepository,
) {
    fun record(targets: List<BoundDevicePushTarget>, results: List<PushDeliveryResult>) {
        val deliveries = targets.zip(results) { target, result -> target.deviceId to result }
        disableUnregisteredDevices(deliveries)
        pushTicketRepository.save(
            deliveries.mapNotNull { (deviceId, result) -> result.ticketId?.let { PushTicketRequest(deviceId, it) } },
            Clock.System.now(),
        )
    }

    fun disableUnregisteredDevices(deliveries: List<Pair<Uuid, PushDeliveryResult>>) {
        boundDevicePushRepository.disablePush(
            deliveries.filter { (_, result) -> result.status == PushDeliveryStatus.DEVICE_NOT_REGISTERED }
                .map { (deviceId, _) -> deviceId }
                .distinct(),
        )
    }
}
