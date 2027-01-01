import { useEffect, useEffectEvent, useRef } from 'react'

const panelEntry = () => ({ calendarPanel: true })

/** Ein offenes Popover oder Blatt hat einen eigenen Eintrag im Verlauf, damit „Zurück“ es schließt. */
export function useCalendarHistory(onBack: () => void) {
    // Next überschreibt den Zustand des Eintrags nach einer Server Action, deshalb zählt auch die gemerkte Adresse.
    const ownUrl = useRef<string>(undefined)
    const isGoingBack = useRef(false)
    const deferred = useRef<(() => void)[]>([])
    const handleBack = useEffectEvent(onBack)

    useEffect(() => {
        const onPopState = () => {
            ownUrl.current = undefined
            handleBack()
            // Erst danach, damit auch Next den Eintrag schon übernommen hat.
            setTimeout(() => {
                isGoingBack.current = false
                deferred.current.splice(0).forEach((action) => action())
            })
        }
        window.addEventListener('popstate', onPopState)
        return () => window.removeEventListener('popstate', onPopState)
    }, [])

    const ownsEntry = () => Boolean(window.history.state?.calendarPanel) || ownUrl.current === window.location.href

    return {
        ownsEntry,
        replaceUrl(url: string) {
            window.history.replaceState(null, '', url)
        },
        showEntry(url: string) {
            if (ownsEntry()) {
                window.history.replaceState(panelEntry(), '', url)
            } else {
                window.history.pushState(panelEntry(), '', url)
            }
            ownUrl.current = window.location.href
        },
        forgetEntry() {
            ownUrl.current = undefined
        },
        goBack() {
            if (isGoingBack.current) return
            isGoingBack.current = true
            window.history.back()
        },
        /** `history.back()` wirkt erst später, was danach die Adresse ändert, wartet darauf. */
        whenSettled(action: () => void) {
            if (isGoingBack.current) {
                deferred.current.push(action)
            } else {
                action()
            }
        },
    }
}
