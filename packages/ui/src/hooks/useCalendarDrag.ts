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
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { cn } from '@repo/ui/lib/utils'

export const movePreviewClass = 'outline-2 -outline-offset-2 outline-dashed outline-ring'

export type MoveEvent = (event: CalendarEvent, period: CalendarPeriod) => void

export type CalendarDrop = { event: CalendarEvent; grabbedDay: string; targetDay: string; distanceY: number }

type DraggedData = { event: CalendarEvent; days: string[] }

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

function dayUnderPointer(activator: Event, days: string[]) {
    const { left, width } = (activator.target as Element).closest('button')!.getBoundingClientRect()
    const column = width ? Math.floor((((activator as globalThis.PointerEvent).clientX - left) / width) * days.length) : 0
    return days[Math.min(Math.max(column, 0), days.length - 1)]
}

export function useCalendarDrag({
    onMoveEvent,
    periodFor,
    isVisible = () => true,
}: {
    onMoveEvent?: MoveEvent
    periodFor: (drop: CalendarDrop) => CalendarPeriod
    /** Tagesflächen reichen über den sichtbaren Ausschnitt hinaus, dort lässt sich nichts ablegen. */
    isVisible?: (point: { x: number; y: number }) => boolean
}) {
    const id = useId()
    const sensors = useSensors(useSensor(MouseOrPenSensor, { activationConstraint: { distance: MINIMUM_DRAG_DISTANCE } }))
    const [grabbed, setGrabbed] = useState<{ event: CalendarEvent; day: string }>()
    const [preview, setPreview] = useState<CalendarEvent>()
    // Ohne Ziehen per Tastatur bliebe die Live-Region von dnd-kit leer und wäre nur ein zweiter Status auf der Seite.
    const [detached] = useState(() => (typeof document === 'undefined' ? undefined : document.createElement('div')))

    const movedEvent = ({ over, delta }: Pick<DragMoveEvent, 'over' | 'delta'>) => {
        if (!grabbed || !over) return undefined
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
            const { event, days } = active.data.current as DraggedData
            setGrabbed({ event, day: dayUnderPointer(activatorEvent, days) })
        },
        onDragMove: (move) => setPreview(movedEvent(move)),
        onDragOver: (move) => setPreview(movedEvent(move)),
        onDragEnd(end) {
            const moved = movedEvent(end)
            reset()
            if (moved && moved.start !== grabbed!.event.start) onMoveEvent?.(grabbed!.event, { start: moved.start, end: moved.end })
        },
        onDragCancel: reset,
    }

    return { context, preview, draggedId: grabbed?.event.id, isMovable: Boolean(onMoveEvent) }
}

/** `days` sind die Tagesspalten, über die sich das gegriffene Stück erstreckt. */
export function useDraggableEvent(event: CalendarEvent, days: string[], { isMovable, isDragged }: { isMovable: boolean; isDragged: boolean }) {
    const disabled = !isMovable || Boolean(event.isDraft)
    const { setNodeRef, listeners } = useDraggable({ id: `${event.id} ${days[0]}`, data: { event, days } satisfies DraggedData, disabled })
    return {
        ref: setNodeRef,
        onPointerDown: listeners?.onPointerDown as ((event: PointerEvent) => void) | undefined,
        className: cn(!disabled && 'cursor-grab select-none', isDragged && 'opacity-40'),
    }
}
