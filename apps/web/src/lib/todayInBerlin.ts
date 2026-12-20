const isoDateInBerlinFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' })

export function todayInBerlin(now = new Date()) {
    return isoDateInBerlinFormat.format(now)
}
