const berlinDateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' })

export function todayInBerlin(now = new Date()) {
    return berlinDateFormat.format(now)
}
