package de.fegsb.user

import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock

/**
 * Lässt Kontozugänge nacheinander einrichten und ersetzen, sonst überschriebe ein gleichzeitiger Aufruf das Passwort
 * eines anderen. Die Sperre reicht, weil genau eine Instanz der API läuft.
 */
class AccountAccessLock(
    private val keycloakClient: KeycloakClient,
    private val keycloakDispatcher: CoroutineDispatcher = Dispatchers.IO,
) {
    private val lock = ReentrantLock()

    suspend fun <T> exclusively(action: () -> T): T = withContext(keycloakDispatcher) {
        if (!lock.tryLock(keycloakClient.timeout.toMillis(), TimeUnit.MILLISECONDS)) {
            throw keycloakClient.unavailable("Another account access has been waiting for Keycloak for too long.")
        }
        try {
            action()
        } finally {
            lock.unlock()
        }
    }
}
