const numberWords = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf']

export function countWaitingRequests(requests: { eventCount: number; answeredEventCount: number }[]) {
    return requests.filter((request) => request.answeredEventCount < request.eventCount).length
}

export function waitingRequestsText(waitingCount: number) {
    const count = numberWords[waitingCount] ?? String(waitingCount)
    return waitingCount > 1 ? `${count} Abfragen warten auf deine Antwort.` : `${count} Abfrage wartet auf deine Antwort.`
}
