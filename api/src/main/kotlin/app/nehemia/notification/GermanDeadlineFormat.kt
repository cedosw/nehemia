package app.nehemia.notification

import kotlinx.datetime.LocalDateTime

fun LocalDateTime.formattedForNotification(): String = "${twoDigits(day)}.${twoDigits(month.ordinal + 1)}.$year " +
    "um ${twoDigits(hour)}:${twoDigits(minute)} Uhr"

private fun twoDigits(value: Int): String = value.toString().padStart(2, '0')
