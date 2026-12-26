import { useRef, type RefObject } from 'react'

export function useFocusAfterConfirm(target: RefObject<HTMLElement | null> | undefined) {
    const isConfirmed = useRef(false)

    return {
        confirmWith: (action: () => void) => () => {
            isConfirmed.current = true
            action()
        },
        focusProps: {
            // läuft beim Öffnen und setzt die Bestätigung einer früheren Rückfrage zurück
            initialFocus: () => {
                isConfirmed.current = false
                return true
            },
            finalFocus: () => {
                const element = isConfirmed.current ? target?.current : null
                if (!element) return true
                // selbst fokussieren, weil Base UI bei einem Container dessen erstes antippbares Kind nimmt
                queueMicrotask(() => element.focus({ preventScroll: true }))
                return false
            },
        },
    }
}
