package de.fegsb.core.db

interface DatabaseFactory {
    fun migrate()
    fun connect()
    fun close()
}
