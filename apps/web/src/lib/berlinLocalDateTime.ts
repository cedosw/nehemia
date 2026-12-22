const berlinParts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
})

export function berlinLocalDateTime(instant: string) {
    return berlinParts.format(new Date(instant)).replace(' ', 'T')
}
