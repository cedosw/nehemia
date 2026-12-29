import java.time.Duration
import java.time.LocalDateTime

data class RetryPolicy(
    val attempts: Int = 4,
    val confirmationDelay: Duration = Duration.ofSeconds(5),
    val retryDelay: Duration = Duration.ofSeconds(30),
)

enum class Outcome { CONFIRMED, WINDOW_OPEN, NOT_CONFIRMED }

data class CommandResult<T>(
    val outcome: Outcome,
    val attempts: Int,
    val lastState: T?,
    val lastError: String?,
)

/** [automatic] ist null, wenn das Wochenprogramm nicht bestätigt und Automatik deshalb nicht gesendet wurde. */
data class ProgramResult(
    val program: CommandResult<ProgramState>,
    val automatic: CommandResult<Status>?,
)

class Commander(
    private val policy: RetryPolicy = RetryPolicy(),
    private val pause: (Duration) -> Unit = { Thread.sleep(it) },
) {
    fun setTemperature(
        thermostat: Thermostat,
        temperature: Double,
    ): CommandResult<Status> =
        sendStatusCommand(
            thermostat,
            send = { thermostat.sendSetPoint(temperature) },
            isApplied = { it.setPoint == temperature },
        )

    fun heatUntil(
        thermostat: Thermostat,
        temperature: Double,
        start: LocalDateTime,
        end: LocalDateTime,
    ): CommandResult<Status> =
        sendStatusCommand(
            thermostat,
            send = { thermostat.sendParty(temperature, start, end) },
            isApplied = { it.mode == MODE_PARTY && it.setPoint == temperature },
        )

    fun activateAutomatic(thermostat: Thermostat): CommandResult<Status> =
        sendStatusCommand(
            thermostat,
            send = { thermostat.sendAutomatic() },
            isApplied = { it.mode == MODE_AUTOMATIC },
        )

    fun writeSetbackProgram(
        thermostat: Thermostat,
        temperature: Double,
    ): ProgramResult {
        val program =
            sendUntilConfirmed(
                send = { thermostat.sendSetbackProgram(temperature) },
                read = { thermostat.programState(temperature) },
                isApplied = { it.stored && it.configPending == false },
                isUnderway = { it.stored },
            )
        val automatic = if (program.outcome == Outcome.CONFIRMED) activateAutomatic(thermostat) else null
        return ProgramResult(program, automatic)
    }

    private fun sendStatusCommand(
        thermostat: Thermostat,
        send: () -> Unit,
        isApplied: (Status) -> Boolean,
    ) = sendUntilConfirmed(send, { thermostat.status() }, isApplied, blocksRetry = { it.windowOpen })

    /** Was schon in der OpenCCU steht, aber noch zum Gerät unterwegs ist, wird abgewartet statt erneut gesendet. */
    private fun <T> sendUntilConfirmed(
        send: () -> Unit,
        read: () -> T,
        isApplied: (T) -> Boolean,
        isUnderway: (T) -> Boolean = { false },
        blocksRetry: (T) -> Boolean = { false },
    ): CommandResult<T> {
        var attempts = 0
        var state: T? = null
        var error: String? = null
        var lastSendAccepted = false

        fun result(outcome: Outcome) =
            CommandResult(outcome, attempts, state, error.takeUnless { outcome == Outcome.CONFIRMED })

        for (round in 1..policy.attempts) {
            if (round > 1) {
                pause(policy.retryDelay)
                val lateReadBack = runCatchingXmlRpc(read).getOrNull()
                state = lateReadBack ?: state
                if (lastSendAccepted && lateReadBack?.let(isApplied) == true) return result(Outcome.CONFIRMED)
                if (state?.let(blocksRetry) == true) return result(Outcome.WINDOW_OPEN)
                if (lastSendAccepted && lateReadBack?.let(isUnderway) == true) continue
            }
            attempts++
            val sent = runCatchingXmlRpc(send)
            lastSendAccepted = sent.isSuccess
            pause(policy.confirmationDelay)
            val readBack = runCatchingXmlRpc(read)
            state = readBack.getOrNull() ?: state
            error = (sent.exceptionOrNull() ?: readBack.exceptionOrNull())?.message
            if (sent.isSuccess && readBack.getOrNull()?.let(isApplied) == true) return result(Outcome.CONFIRMED)
            if (state?.let(blocksRetry) == true) return result(Outcome.WINDOW_OPEN)
        }
        return result(Outcome.NOT_CONFIRMED)
    }
}

fun <T> runCatchingXmlRpc(block: () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: XmlRpcException) {
        Result.failure(e)
    }
