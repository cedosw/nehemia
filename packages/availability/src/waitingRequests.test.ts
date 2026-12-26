import { describe, expect, it } from 'vitest'
import { countWaitingRequests, waitingRequestsText } from './waitingRequests'

describe('wartende Abfragen', () => {
    it('zählt nur Abfragen, denen noch Antworten fehlen', () => {
        expect(
            countWaitingRequests([
                { eventCount: 6, answeredEventCount: 4 },
                { eventCount: 5, answeredEventCount: 5 },
                { eventCount: 5, answeredEventCount: 0 },
            ]),
        ).toBe(2)
    })

    it('nennt die Anzahl passend für keine, eine und mehrere, ab 13 als Ziffer', () => {
        expect(waitingRequestsText(0)).toBe('Keine Abfrage wartet auf deine Antwort.')
        expect(waitingRequestsText(1)).toBe('Eine Abfrage wartet auf deine Antwort.')
        expect(waitingRequestsText(2)).toBe('Zwei Abfragen warten auf deine Antwort.')
        expect(waitingRequestsText(13)).toBe('13 Abfragen warten auf deine Antwort.')
    })
})
