package app.nehemia.notification

data class SmtpSettings(val host: String, val port: Int, val user: String?, val password: String?, val from: String)
