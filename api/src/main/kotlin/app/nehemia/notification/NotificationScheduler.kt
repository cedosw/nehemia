package app.nehemia.notification

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.slf4j.LoggerFactory
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes

class NotificationScheduler(
    private val notificationService: NotificationService,
    private val pushReceiptService: PushReceiptService,
    private val backgroundScope: CoroutineScope,
) {
    private val logger = LoggerFactory.getLogger(NotificationScheduler::class.java)

    fun start() {
        backgroundScope.launch {
            while (isActive) {
                val now = Clock.System.now()
                runLogged("Sending due reminders") { notificationService.sendDueReminders(now) }
                runLogged("Fetching due push receipts") { pushReceiptService.fetchDueReceipts(now) }
                delay(CHECK_INTERVAL)
            }
        }
    }

    private fun runLogged(description: String, task: () -> Unit) {
        try {
            task()
        } catch (exception: CancellationException) {
            throw exception
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            logger.error("{} failed.", description, exception)
        }
    }

    private companion object {
        val CHECK_INTERVAL = 1.minutes
    }
}
