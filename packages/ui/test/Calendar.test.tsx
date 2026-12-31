import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CalendarList } from '@repo/ui/components/CalendarList'
import { CalendarMiniMonth } from '@repo/ui/components/CalendarMiniMonth'
import { CalendarMonth } from '@repo/ui/components/CalendarMonth'
import { CalendarMonthCompact } from '@repo/ui/components/CalendarMonthCompact'
import { CalendarTimeGrid } from '@repo/ui/components/CalendarTimeGrid'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'

const service: CalendarEvent = {
    id: 'gottesdienst',
    title: 'Familiengottesdienst',
    start: '2027-01-17T10:00',
    end: '2027-01-17T11:30',
    location: 'Gemeindesaal',
    color: 'SALBEI',
    typeName: 'Gottesdienst',
}
const prayerWeek: CalendarEvent = {
    id: 'gebet',
    title: 'Gebetswoche',
    start: '2027-01-11T19:30',
    end: '2027-01-16T20:30',
    color: 'FLIEDER',
}
const retreat: CalendarEvent = {
    id: 'freizeit',
    title: 'Freizeit',
    start: '2027-01-23T18:00',
    end: '2027-01-26T12:00',
    color: 'LAGUNE',
}
const serviceName = 'Familiengottesdienst, Sonntag, 17. Januar 2027, 10:00 bis 11:30 Uhr'

describe('CalendarMonth', () => {
    it('zeigt an mehrtägigen Balken Start- und Endzeit, an abgeschnittenen Enden keine', () => {
        render(<CalendarMonth month="2027-01" today="2027-01-01" events={[prayerWeek, retreat]} />)

        const [week] = screen.getAllByRole('button', { name: /^Gebetswoche/ })
        expect(week.textContent).toBe('19:30 Gebetswochebis 20:30')
        expect(week.dataset).not.toHaveProperty('continuesBefore')
        expect(week.dataset).not.toHaveProperty('continuesAfter')

        const [first, second] = screen.getAllByRole('button', { name: /^Freizeit/ })
        expect(first.textContent).toBe('18:00 Freizeit')
        expect(first.dataset).not.toHaveProperty('continuesBefore')
        expect(first.dataset).toHaveProperty('continuesAfter')
        expect(second.textContent).toBe('Freizeitbis 12:00')
        expect(second.dataset).toHaveProperty('continuesBefore')
        expect(second.dataset).not.toHaveProperty('continuesAfter')
    })

    it('erreicht Veranstaltungen und leere Zellen per Tastatur und meldet sie mit Element', async () => {
        const user = userEvent.setup()
        const onSelectEvent = vi.fn()
        const onSelectEmpty = vi.fn()
        render(
            <CalendarMonth month="2027-01" today="2027-01-01" events={[service]} onSelectEvent={onSelectEvent} onSelectEmpty={onSelectEmpty} />,
        )

        const cell = screen.getByRole('button', { name: 'Veranstaltung am So., 17. Januar anlegen' })
        const bar = screen.getByRole('button', { name: serviceName })
        expect(cell.tabIndex).toBe(0)
        cell.focus()
        await user.keyboard('{Enter}')
        bar.focus()
        await user.keyboard('{Enter}')

        expect(onSelectEmpty).toHaveBeenCalledWith({ day: '2027-01-17' }, cell)
        expect(onSelectEvent).toHaveBeenCalledWith(service, bar)
    })

    it('meldet „Tag öffnen“ und „weitere anzeigen“', async () => {
        const user = userEvent.setup()
        const onOpenDay = vi.fn()
        const onShowMore = vi.fn()
        const many = Array.from({ length: 5 }, (_, index) => ({ ...service, id: `t${index}` }))
        render(<CalendarMonth month="2027-01" today="2027-01-01" events={many} onOpenDay={onOpenDay} onShowMore={onShowMore} />)

        await user.click(screen.getByRole('button', { name: 'Sonntag, 17. Januar 2027 öffnen' }))
        const more = screen.getByRole('button', { name: '2 weitere am So., 17. Januar anzeigen' })
        await user.click(more)

        expect(more.textContent).toBe('+2 weitere')
        expect(onOpenDay).toHaveBeenCalledWith('2027-01-17')
        expect(onShowMore).toHaveBeenCalledWith('2027-01-17', more)
    })

    it('nennt den Ersten mit Monat und hebt heute hervor', () => {
        render(<CalendarMonth month="2027-01" today="2027-01-05" events={[]} />)

        expect(screen.getByRole('button', { name: 'Freitag, 1. Januar 2027 öffnen' }).textContent).toBe('1. Jan')
        expect(screen.getByRole('button', { name: 'Dienstag, 5. Januar 2027 öffnen' }).getAttribute('aria-current')).toBe('date')
    })
})

describe('CalendarTimeGrid', () => {
    it('zeigt Kalenderwoche, mehrtägige Veranstaltungen und Blöcke mit Ort', () => {
        render(<CalendarTimeGrid view="week" date="2027-01-17" now="2027-01-12T12:00" events={[service, prayerWeek]} />)

        expect(screen.getByText('KW 2')).toBeDefined()
        expect(screen.getByRole('button', { name: /^Gebetswoche/ }).textContent).toBe('19:30 Gebetswochebis 20:30')
        expect(screen.getByRole('button', { name: serviceName }).textContent).toBe('Familiengottesdienst10:00 bis 11:30Gemeindesaal')
    })

    it('meldet die angeklickte halbe Stunde', () => {
        const onSelectEmpty = vi.fn()
        render(<CalendarTimeGrid view="day" date="2027-01-17" now="2027-01-12T12:00" events={[]} onSelectEmpty={onSelectEmpty} />)

        const slot = screen.getByRole('button', { name: 'Veranstaltung am So., 17. Januar um 10:30 anlegen' })
        fireEvent.click(slot)

        expect(onSelectEmpty).toHaveBeenCalledWith({ day: '2027-01-17', time: '10:30' }, slot)
    })

    it('hat für die leeren Zeiten einen Tabstopp und bewegt ihn mit den Pfeiltasten', async () => {
        const user = userEvent.setup()
        const { container } = render(<CalendarTimeGrid view="week" date="2027-01-11" now="2027-02-01T12:00" events={[]} />)
        const tabStops = () => [...container.querySelectorAll<HTMLElement>('[data-position][tabindex="0"]')]

        expect(tabStops().map((slot) => slot.getAttribute('aria-label'))).toEqual(['Veranstaltung am Mo., 11. Januar um 08:30 anlegen'])
        tabStops()[0].focus()
        await user.keyboard('{ArrowDown}{ArrowRight}')

        expect(document.activeElement?.getAttribute('aria-label')).toBe('Veranstaltung am Di., 12. Januar um 09:00 anlegen')
        expect(tabStops()).toEqual([document.activeElement])
    })

    it('öffnet bei etwa 8:30 Uhr und zeigt „jetzt“ nur am heutigen Tag', () => {
        const { container } = render(<CalendarTimeGrid view="week" date="2027-01-11" now="2027-01-12T12:00" events={[]} />)

        expect(container.querySelector('[data-slot="calendar-time-grid"]')!.scrollTop).toBe(408)
        const columns = [...container.querySelectorAll('[data-slot="calendar-day-column"]')]
        expect(columns.map((column) => column.querySelector('[data-slot="calendar-now"]') !== null)).toEqual(
            [false, true, false, false, false, false, false],
        )
    })
})

describe('CalendarMiniMonth', () => {
    it('blättert und wählt einen Tag', async () => {
        const user = userEvent.setup()
        const onMonthChange = vi.fn()
        const onSelectDay = vi.fn()
        render(
            <CalendarMiniMonth
                month="2027-01"
                today="2027-01-05"
                selected="2027-01-10"
                onMonthChange={onMonthChange}
                onSelectDay={onSelectDay}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Voriger Monat' }))
        await user.click(screen.getByRole('button', { name: 'Nächster Monat' }))
        await user.click(screen.getByRole('button', { name: 'Sonntag, 17. Januar 2027' }))

        expect(onMonthChange.mock.calls).toEqual([['2026-12'], ['2027-02']])
        expect(onSelectDay).toHaveBeenCalledWith('2027-01-17')
        expect(screen.getByRole('button', { name: 'Sonntag, 10. Januar 2027' }).getAttribute('aria-pressed')).toBe('true')
        expect(screen.getByRole('button', { name: 'Dienstag, 5. Januar 2027' }).getAttribute('aria-current')).toBe('date')
    })
})

describe('CalendarList', () => {
    it('gruppiert nach Tagen und zeigt mehrtägige mit Ende', async () => {
        const user = userEvent.setup()
        const onSelectEvent = vi.fn()
        const onOpenDay = vi.fn()
        render(<CalendarList events={[service, prayerWeek]} emptyText="leer" onSelectEvent={onSelectEvent} onOpenDay={onOpenDay} />)

        expect(screen.getAllByRole('button', { name: /öffnen$/ }).map((day) => day.textContent)).toEqual(['11Mo.', '17So.'])
        expect(screen.getByText('19:30 bis Sa., 16. Januar, 20:30')).toBeDefined()
        const entry = screen.getByRole('button', { name: `${serviceName}, Gottesdienst, Gemeindesaal` })
        expect(within(entry).getByText('Gottesdienst')).toBeDefined()
        await user.click(entry)
        await user.click(screen.getByRole('button', { name: 'Sonntag, 17. Januar 2027 öffnen' }))

        expect(onSelectEvent).toHaveBeenCalledWith(service, entry)
        expect(onOpenDay).toHaveBeenCalledWith('2027-01-17')
    })

    it('zeigt unter 24 Stunden über Mitternacht nur am ersten Tag', () => {
        const night: CalendarEvent = { ...service, start: '2027-01-15T20:00', end: '2027-01-16T01:00' }
        render(<CalendarList events={[night]} emptyText="leer" />)

        expect(screen.getAllByRole('button', { name: /öffnen$/ })).toHaveLength(1)
    })

    it('zeigt den übergebenen Text, wenn es nichts gibt', () => {
        render(<CalendarList events={[]} emptyText="Keine Veranstaltungen in diesem Monat." />)

        expect(screen.getByText('Keine Veranstaltungen in diesem Monat.')).toBeDefined()
    })
})

describe('CalendarMonthCompact', () => {
    it('zeigt höchstens drei Punkte je Tag und die Liste des gewählten Tages', async () => {
        const user = userEvent.setup()
        const onSelectDay = vi.fn()
        const many = Array.from({ length: 4 }, (_, index) => ({ ...service, id: `t${index}`, title: `Termin ${index}` }))
        render(
            <CalendarMonthCompact
                month="2027-01"
                today="2027-01-01"
                selected="2027-01-17"
                events={many}
                emptyText="leer"
                headingLevel={3}
                onSelectDay={onSelectDay}
            />,
        )

        const sunday = screen.getByRole('button', { name: 'Sonntag, 17. Januar 2027, 4 Veranstaltungen' })
        expect(sunday.querySelectorAll('[data-slot="calendar-dot"]')).toHaveLength(3)
        expect(screen.getByRole('heading', { level: 3, name: 'Sonntag, 17. Januar 2027' })).toBeDefined()
        expect(screen.getAllByRole('button', { name: /^Termin/ })).toHaveLength(4)
        await user.click(screen.getByRole('button', { name: 'Montag, 18. Januar 2027, 0 Veranstaltungen' }))

        expect(onSelectDay).toHaveBeenCalledWith('2027-01-18')
    })
})
