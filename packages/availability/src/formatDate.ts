const weekdays = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.']
const months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

function parseLocalDateTime(localDateTime: string) {
    const [, year, month, day, hour, minute] = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localDateTime) ?? []
    return { year: Number(year), month: Number(month), day: Number(day), hour, minute }
}

export function formatDateWithWeekday(localDateTime: string) {
    const { year, month, day } = parseLocalDateTime(localDateTime)
    const weekday = weekdays[new Date(year, month - 1, day).getDay()]
    return `${weekday}, ${day}. ${months[month - 1]} ${year}`
}

export function formatTime(localDateTime: string) {
    const { hour, minute } = parseLocalDateTime(localDateTime)
    return `${hour}:${minute} Uhr`
}
