package de.fegsb.notification

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.slf4j.LoggerFactory
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes

class ReminderScheduler(
    private val notificationService: NotificationService,
    private val backgroundScope: CoroutineScope,
) {
    private val logger = LoggerFactory.getLogger(ReminderScheduler::class.java)

    fun start() {
        backgroundScope.launch {
            while (isActive) {
                try {
                    notificationService.sendDueReminders(Clock.System.now())
                } catch (exception: CancellationException) {
                    throw exception
                } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                    logger.error("Sending due reminders failed.", exception)
                }
                delay(CHECK_INTERVAL)
            }
        }
    }

    private companion object {
        val CHECK_INTERVAL = 1.minutes
    }
}
