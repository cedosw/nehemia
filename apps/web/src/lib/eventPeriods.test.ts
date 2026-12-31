import { describe, expect, it } from 'vitest'
import { pastPeriod, upcomingPeriod } from './eventPeriods'

describe('Zeiträume für Veranstaltungen', () => {
    it('reicht für kommende von heute bis heute in einem Jahr', () => {
        expect(upcomingPeriod('2026-12-31')).toEqual({ from: '2026-12-31', to: '2027-12-31' })
    })

    it('reicht für vergangene von heute vor einem Jahr bis gestern', () => {
        expect(pastPeriod('2027-01-01')).toEqual({ from: '2026-01-01', to: '2026-12-31' })
    })
})
