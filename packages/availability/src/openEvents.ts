export function countOpenEvents(answers: (string | null)[]) {
    return answers.filter((answer) => answer === null).length
}

export function openEventsText(openCount: number) {
    if (openCount === 0) return 'Fertig, alles beantwortet ✓'
    return `Noch ${openCount} ${openCount === 1 ? 'Termin' : 'Termine'} offen`
}
