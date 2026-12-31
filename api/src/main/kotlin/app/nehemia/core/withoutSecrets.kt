package app.nehemia.core

private val SECRET_PATH = Regex("""(/api/v1/calendar/)[^?]+""")

fun String.withoutSecrets(): String = replace(SECRET_PATH, "$1[gekuerzt]")
