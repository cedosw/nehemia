package app.nehemia.core

private val SECRET_PATH = Regex("(${Regex.escape("$API_PATH$CALENDAR_FEED_PATH/")})[^?]+")

fun String.withoutSecrets(): String = replace(SECRET_PATH, "$1[gekuerzt]")
