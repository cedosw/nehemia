package de.fegsb.notification

import de.fegsb.user.BoundDevicePushRepository
import de.fegsb.user.BoundDevicePushTarget
import kotlin.time.Clock

class PushDeliveryRecorder(
    private val boundDevicePushRepository: BoundDevicePushRepository,
    private val pushTicketRepository: PushTicketRepository,
) {
    fun record(targets: List<BoundDevicePushTarget>, results: List<PushDeliveryResult>) {
        val deliveries = targets.zip(results)
        boundDevicePushRepository.disablePush(
            deliveries.filter { (_, result) -> result.status == PushDeliveryStatus.DEVICE_NOT_REGISTERED }
                .map { (target, _) -> target.deviceId },
        )
        pushTicketRepository.save(
            deliveries.mapNotNull { (target, result) ->
                result.ticketId?.let { PushTicketRequest(target.deviceId, it) }
            },
            Clock.System.now(),
        )
    }
}
