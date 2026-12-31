import { useSyncExternalStore } from 'react'

const narrowWindowQuery = '(max-width: 767px)'

function subscribe(onChange: () => void) {
    const media = window.matchMedia(narrowWindowQuery)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
}

/** `undefined`, solange die Breite noch unbekannt ist, also beim Rendern auf dem Server. */
export function useSchmalesFenster(): boolean | undefined {
    return useSyncExternalStore<boolean | undefined>(
        subscribe,
        () => window.matchMedia(narrowWindowQuery).matches,
        () => undefined
    )
}
