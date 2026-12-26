const numberWords = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf']

export function countRequestsWithOpenAnswers(requests: { eventCount: number; answeredEventCount: number }[]) {
    return requests.filter((request) => request.answeredEventCount < request.eventCount).length
}

export function openRequestsText(openCount: number) {
    const count = numberWords[openCount] ?? String(openCount)
    return openCount > 1 ? `${count} Abfragen warten auf deine Antwort.` : `${count} Abfrage wartet auf deine Antwort.`
}
