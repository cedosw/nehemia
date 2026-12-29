package app.nehemia.core.db

interface DatabaseFactory {
    fun migrate()
    fun connect()
    fun isReady(): Boolean
    fun close()
}
