import { fireEvent } from '@testing-library/react'
import { vi } from 'vitest'

const CELL = 100
export const PIXELS_PER_HOUR = 48

type Point = { x: number; y: number }

/** jsdom berechnet kein Layout: Tageszellen liegen als Raster von 100 × 100 Pixeln, Tagesspalten nebeneinander. */
export function stubLayout() {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const slot = this.getAttribute('data-slot')
        const indexAmong = (name: string) => [...document.querySelectorAll(`[data-slot="${name}"]`)].indexOf(this)
        if (slot === 'calendar-day-cell') {
            const index = indexAmong(slot)
            return new DOMRect((index % 7) * CELL, Math.floor(index / 7) * CELL, CELL, CELL)
        }
        if (slot === 'calendar-time-grid') return new DOMRect(0, 0, 7 * CELL, 24 * PIXELS_PER_HOUR)
        if (slot === 'calendar-day-column') return new DOMRect(indexAmong(slot) * CELL, 0, CELL, 24 * PIXELS_PER_HOUR)
        if (slot === 'calendar-bar') {
            const [, column, span] = /(\d+) \/ span (\d+)/.exec((this as HTMLElement).style.gridColumn) ?? ['', '1', '1']
            return new DOMRect((Number(column) - 1) * CELL, 0, Number(span) * CELL, 20)
        }
        return new DOMRect(0, 0, 0, 0)
    })
}

export function centerOfDay(day: string): Point {
    const { x, y, width, height } = document.querySelector(`[data-slot="calendar-day-cell"][data-day="${day}"]`)!.getBoundingClientRect()
    return { x: x + width / 2, y: y + height / 2 }
}

export function startDrag(element: Element, from: Point, to: Point, pointerType = 'mouse') {
    const pointer = { pointerType, isPrimary: true, button: 0 }
    fireEvent.pointerDown(element, { ...pointer, clientX: from.x, clientY: from.y })
    fireEvent.pointerMove(document, { ...pointer, clientX: from.x + 10, clientY: from.y })
    fireEvent.pointerMove(document, { ...pointer, clientX: to.x, clientY: to.y })
}

export function drag(element: Element, from: Point, to: Point, pointerType = 'mouse') {
    startDrag(element, from, to, pointerType)
    fireEvent.pointerUp(document, { pointerType, isPrimary: true, button: 0, clientX: to.x, clientY: to.y })
}
