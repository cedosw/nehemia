import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import {
    MINUTES_PER_DAY,
    addDays,
    addMonths,
    compareByStart,
    dayOf,
    isMultiDay,
    lastDayOf,
    minutesBetween,
    weekOf,
} from '@repo/ui/lib/calendarTime'

export const MINIMUM_BLOCK_MINUTES = 25
const MINIMUM_MONTH_WEEKS = 5

export function monthWeeks(month: string) {
    const lastDay = addDays(`${addMonths(month, 1)}-01`, -1)
    const weeks = [weekOf(`${month}-01`)]
    while (weeks.length < MINIMUM_MONTH_WEEKS || weeks.at(-1)![6] < lastDay) {
        weeks.push(weekOf(addDays(weeks.at(-1)![6], 1)))
    }
    return weeks
}

export type Bar = {
    event: CalendarEvent
    column: number
    span: number
    lane: number
    continuesBefore: boolean
    continuesAfter: boolean
}

/** Balken über zusammenhängende Tage, jeder in der obersten freien Zeile: erst der Entwurf, damit er sichtbar bleibt, dann mehrtägige. */
export function layoutBars(events: CalendarEvent[], days: string[]): Bar[] {
    const firstDay = days[0]
    const lastDay = days[days.length - 1]
    const lanes: boolean[][] = []

    return events
        .filter((event) => dayOf(event.start) <= lastDay && lastDayOf(event) >= firstDay)
        .sort(
            (first, second) =>
                Number(second.isDraft ?? false) - Number(first.isDraft ?? false) ||
                Number(isMultiDay(second)) - Number(isMultiDay(first)) ||
                compareByStart(first, second),
        )
        .map((event) => {
            const continuesBefore = dayOf(event.start) < firstDay
            const continuesAfter = lastDayOf(event) > lastDay
            const column = continuesBefore ? 0 : days.indexOf(dayOf(event.start))
            const span = (continuesAfter ? days.length - 1 : days.indexOf(lastDayOf(event))) - column + 1
            const columns = Array.from({ length: span }, (_, index) => column + index)
            let lane = lanes.findIndex((taken) => columns.every((index) => !taken[index]))
            if (lane < 0) lane = lanes.push([]) - 1
            columns.forEach((index) => (lanes[lane][index] = true))
            return { event, column, span, lane, continuesBefore, continuesAfter }
        })
}

const touches = (bar: Bar, column: number) => bar.column <= column && column < bar.column + bar.span

/** Passt ein Tag nicht in die Zeilen, gehört seine letzte Zeile dem Hinweis „+n weitere“. */
export function limitRows(bars: Bar[], rows: number) {
    const columns = Array.from({ length: 7 }, (_, index) => index)
    const hidden = new Set(bars.filter((bar) => bar.lane >= rows))
    const inLastRow = bars.filter((bar) => bar.lane === rows - 1)

    let newlyHidden: Bar[]
    do {
        newlyHidden = inLastRow.filter(
            (bar) => !hidden.has(bar) && [...hidden].some((other) => columns.some((index) => touches(bar, index) && touches(other, index))),
        )
        newlyHidden.forEach((bar) => hidden.add(bar))
    } while (newlyHidden.length > 0)

    return {
        visible: bars.filter((bar) => !hidden.has(bar)),
        hiddenPerColumn: columns.map((index) => [...hidden].filter((bar) => touches(bar, index)).length),
    }
}

export type Block = {
    event: CalendarEvent
    startMinute: number
    endMinute: number
    column: number
    columnCount: number
}

/** Wo der Block steht: mindestens so hoch wie die Mindesthöhe und nie über das Ende des Tages hinaus. */
export function visibleSpan({ startMinute, endMinute }: Pick<Block, 'startMinute' | 'endMinute'>) {
    const top = Math.min(startMinute, MINUTES_PER_DAY - MINIMUM_BLOCK_MINUTES)
    return { top, bottom: Math.max(endMinute, top + MINIMUM_BLOCK_MINUTES) }
}

/** Die Blöcke eines Tages: Überschneidende teilen sich die Breite in Spalten. */
export function layoutTimedDay(events: CalendarEvent[], day: string): Block[] {
    const midnight = `${day}T00:00`
    const blocks = events
        .filter((event) => !isMultiDay(event))
        .sort(compareByStart)
        .flatMap((event) => {
            const start = minutesBetween(midnight, event.start)
            const end = minutesBetween(midnight, event.end)
            const startsToday = start >= 0 && start < MINUTES_PER_DAY
            if (!startsToday && !(start < 0 && end > 0)) return []
            return [{ event, startMinute: Math.max(start, 0), endMinute: Math.min(end, MINUTES_PER_DAY), column: 0, columnCount: 1 }]
        })
        .sort((first, second) => first.startMinute - second.startMinute)

    let cluster: Block[] = []
    let columnEnds: number[] = []
    const closeCluster = () => {
        cluster.forEach((block) => (block.columnCount = columnEnds.length))
        cluster = []
        columnEnds = []
    }
    for (const block of blocks) {
        const { top, bottom } = visibleSpan(block)
        if (columnEnds.every((end) => end <= top)) closeCluster()
        const free = columnEnds.findIndex((end) => end <= top)
        block.column = free < 0 ? columnEnds.length : free
        columnEnds[block.column] = bottom
        cluster.push(block)
    }
    closeCluster()
    return blocks
}
