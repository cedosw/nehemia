import { useSyncExternalStore } from 'react'

export const hiddenTypesStorageKey = 'nehemia.kalender.ausgeblendeteVeranstaltungsarten'
const changeEvent = 'nehemia:veranstaltungsartfilter'

function subscribe(onChange: () => void) {
    window.addEventListener(changeEvent, onChange)
    window.addEventListener('storage', onChange)
    return () => {
        window.removeEventListener(changeEvent, onChange)
        window.removeEventListener('storage', onChange)
    }
}

function parseIds(stored: string | null): string[] {
    try {
        const parsed: unknown = JSON.parse(stored ?? '[]')
        return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []
    } catch {
        return []
    }
}

export function useVeranstaltungsartfilter() {
    const stored = useSyncExternalStore(
        subscribe,
        () => window.localStorage.getItem(hiddenTypesStorageKey),
        () => null
    )
    const hiddenTypeIds = parseIds(stored)

    const setTypeShown = (typeId: string, isShown: boolean) => {
        const others = hiddenTypeIds.filter((id) => id !== typeId)
        window.localStorage.setItem(hiddenTypesStorageKey, JSON.stringify(isShown ? others : [...others, typeId]))
        window.dispatchEvent(new Event(changeEvent))
    }

    return { hiddenTypeIds, setTypeShown }
}
