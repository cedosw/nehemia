import {
    type DndContextProps,
    type DragMoveEvent,
    PointerSensor,
    type PointerSensorOptions,
    pointerWithin,
    useDraggable,
    useSensor,
    useSensors,
} from '@dnd-kit/core'
import { type PointerEvent, useId, useState } from 'react'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import type { CalendarPeriod, ResizeEdge } from '@repo/ui/lib/calendarMove'
import { cn } from '@repo/ui/lib/utils'

export type ChangeEventPeriod = (event: CalendarEvent, period: CalendarPeriod) => void

export type CalendarDrop = { event: CalendarEvent; grabbedDay: string; targetDay: string; distanceY: number }

type DraggedData = { event: CalendarEvent } & ({ coveredDays: string[] } | { edge: ResizeEdge })

type Grabbed = { event: CalendarEvent } & ({ day: string } | { edge: ResizeEdge })

export type Resizing = {
    onResizeEvent: ChangeEventPeriod
    periodFor: (event: CalendarEvent, edge: ResizeEdge, distanceY: number) => CalendarPeriod
}

const MINIMUM_DRAG_DISTANCE = 5

/** Touch bleibt dem Scrollen und dem Antippen vorbehalten. */
class MouseOrPenSensor extends PointerSensor {
    static activators = [
        {
            eventName: 'onPointerDown' as const,
            handler: ({ nativeEvent }: PointerEvent, { onActivation }: PointerSensorOptions) => {
                if (!nativeEvent.isPrimary || nativeEvent.button !== 0 || nativeEvent.pointerType === 'touch') return false
                onActivation?.({ event: nativeEvent })
                return true
            },
        },
    ]
}

const silent = () => undefined
const announcements = { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent }

function dayUnderPointer(activator: Event, coveredDays: string[]) {
    const { left, width } = (activator.target as Element).closest('button')!.getBoundingClientRect()
    const column = width ? Math.floor((((activator as globalThis.PointerEvent).clientX - left) / width) * coveredDays.length) : 0
    return coveredDays[Math.min(Math.max(column, 0), coveredDays.length - 1)]
}

export function useCalendarDrag({
    onMoveEvent,
    periodFor,
    resizing,
    isVisible = () => true,
}: {
    onMoveEvent?: ChangeEventPeriod
    periodFor: (drop: CalendarDrop) => CalendarPeriod
    resizing?: Resizing
    /** Tagesflächen reichen über den sichtbaren Ausschnitt hinaus, dort lässt sich nichts ablegen. */
    isVisible?: (point: { x: number; y: number }) => boolean
}) {
    const id = useId()
    const sensors = useSensors(useSensor(MouseOrPenSensor, { activationConstraint: { distance: MINIMUM_DRAG_DISTANCE } }))
    const [grabbed, setGrabbed] = useState<Grabbed>()
    const [preview, setPreview] = useState<CalendarEvent>()
    // Ohne Ziehen per Tastatur bliebe die Live-Region von dnd-kit leer und wäre nur ein zweiter Status auf der Seite.
    const [detached] = useState(() => (typeof document === 'undefined' ? undefined : document.createElement('div')))

    const movedEvent = ({ over, delta }: Pick<DragMoveEvent, 'over' | 'delta'>) => {
        if (!grabbed) return undefined
        // Die Dauer folgt nur dem senkrechten Weg, wo der Zeiger sonst steht, ist egal.
        if ('edge' in grabbed) return { ...grabbed.event, ...resizing!.periodFor(grabbed.event, grabbed.edge, delta.y) }
        if (!over) return undefined
        const drop = { event: grabbed.event, grabbedDay: grabbed.day, targetDay: over.data.current!.day as string, distanceY: delta.y }
        return { ...grabbed.event, ...periodFor(drop) }
    }
    const reset = () => {
        setGrabbed(undefined)
        setPreview(undefined)
    }

    const context: DndContextProps = {
        id,
        sensors,
        collisionDetection: (collision) =>
            collision.pointerCoordinates && isVisible(collision.pointerCoordinates) ? pointerWithin(collision) : [],
        accessibility: { announcements, container: detached, screenReaderInstructions: { draggable: '' } },
        onDragStart({ active, activatorEvent }) {
            const data = active.data.current as DraggedData
            setGrabbed('edge' in data ? data : { event: data.event, day: dayUnderPointer(activatorEvent, data.coveredDays) })
        },
        onDragMove: (move) => setPreview(movedEvent(move)),
        onDragOver: (move) => setPreview(movedEvent(move)),
        onDragEnd(end) {
            const moved = movedEvent(end)
            reset()
            if (!moved || (moved.start === grabbed!.event.start && moved.end === grabbed!.event.end)) return
            const report = 'edge' in grabbed! ? resizing?.onResizeEvent : onMoveEvent
            report?.(grabbed!.event, { start: moved.start, end: moved.end })
        },
        onDragCancel: reset,
    }

    return {
        context,
        preview,
        draggedId: grabbed?.event.id,
        isResizing: Boolean(grabbed && 'edge' in grabbed),
        isMovable: Boolean(onMoveEvent),
        isResizable: Boolean(resizing),
    }
}

const pointerDownOf = (listeners: ReturnType<typeof useDraggable>['listeners']) =>
    listeners?.onPointerDown as ((event: PointerEvent) => void) | undefined

export function useDraggableEvent(event: CalendarEvent, coveredDays: string[], { isMovable, isDragged }: { isMovable: boolean; isDragged: boolean }) {
    const disabled = !isMovable || Boolean(event.isDraft)
    const { setNodeRef, listeners } = useDraggable({ id: `${event.id} ${coveredDays[0]}`, data: { event, coveredDays } satisfies DraggedData, disabled })
    return {
        ref: setNodeRef,
        onPointerDown: pointerDownOf(listeners),
        className: cn(!disabled && 'cursor-grab select-none', isDragged && 'opacity-40'),
    }
}

export function useResizeHandle(event: CalendarEvent, edge: ResizeEdge, day: string) {
    const { setNodeRef, listeners } = useDraggable({ id: `${event.id} ${day} ${edge}`, data: { event, edge } satisfies DraggedData })
    return { ref: setNodeRef, onPointerDown: pointerDownOf(listeners) }
}
