import java.time.Duration
import java.time.LocalDateTime

data class RetryPolicy(
    val attempts: Int = 4,
    val confirmationDelay: Duration = Duration.ofSeconds(5),
    val retryDelay: Duration = Duration.ofSeconds(30),
)

enum class Outcome { CONFIRMED, WINDOW_OPEN, NOT_CONFIRMED }

data class CommandResult(
    val outcome: Outcome,
    val attempts: Int,
    val lastStatus: Status?,
    val lastError: String?,
)

class Commander(
    private val policy: RetryPolicy = RetryPolicy(),
    private val pause: (Duration) -> Unit = { Thread.sleep(it) },
) {
    fun setTemperature(
        thermostat: Thermostat,
        temperature: Double,
    ): CommandResult =
        sendUntilConfirmed(
            thermostat,
            send = { thermostat.sendSetPoint(temperature) },
            isApplied = { it.setPoint == temperature },
        )

    fun heatUntil(
        thermostat: Thermostat,
        temperature: Double,
        start: LocalDateTime,
        end: LocalDateTime,
    ): CommandResult =
        sendUntilConfirmed(
            thermostat,
            send = { thermostat.sendParty(temperature, start, end) },
            isApplied = { it.mode == MODE_PARTY && it.setPoint == temperature },
        )

    private fun sendUntilConfirmed(
        thermostat: Thermostat,
        send: () -> Unit,
        isApplied: (Status) -> Boolean,
    ): CommandResult {
        var attempt = 0
        var status: Status? = null
        var error: String? = null
        var lastSendAccepted = false
        while (attempt < policy.attempts) {
            if (attempt > 0) {
                pause(policy.retryDelay)
                val lateReadBack = runCatchingXmlRpc { thermostat.status() }.getOrNull()
                status = lateReadBack ?: status
                if (lastSendAccepted && lateReadBack?.let(isApplied) == true) {
                    return CommandResult(Outcome.CONFIRMED, attempt, status, null)
                }
                if (status?.windowOpen == true) return CommandResult(Outcome.WINDOW_OPEN, attempt, status, error)
            }
            attempt++
            val sent = runCatchingXmlRpc(send)
            lastSendAccepted = sent.isSuccess
            pause(policy.confirmationDelay)
            val readBack = runCatchingXmlRpc { thermostat.status() }
            status = readBack.getOrNull() ?: status
            error = (sent.exceptionOrNull() ?: readBack.exceptionOrNull())?.message
            if (sent.isSuccess && readBack.getOrNull()?.let(isApplied) == true) {
                return CommandResult(Outcome.CONFIRMED, attempt, status, null)
            }
            if (status?.windowOpen == true) return CommandResult(Outcome.WINDOW_OPEN, attempt, status, error)
        }
        return CommandResult(Outcome.NOT_CONFIRMED, attempt, status, error)
    }
}

fun <T> runCatchingXmlRpc(block: () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: XmlRpcException) {
        Result.failure(e)
    }
