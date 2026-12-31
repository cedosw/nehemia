function shiftDate(date: string, { years = 0, days = 0 }) {
    const day = new Date(`${date}T00:00:00Z`)
    day.setUTCFullYear(day.getUTCFullYear() + years)
    day.setUTCDate(day.getUTCDate() + days)
    return day.toISOString().slice(0, 10)
}

export function upcomingPeriod(today: string) {
    return { from: today, to: shiftDate(today, { years: 1 }) }
}

export function pastPeriod(today: string) {
    return { from: shiftDate(today, { years: -1 }), to: shiftDate(today, { days: -1 }) }
}
