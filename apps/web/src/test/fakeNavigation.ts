import { useSyncExternalStore } from 'react'
import { vi } from 'vitest'

const urlListeners = new Set<() => void>()
const notifyUrlListeners = () => urlListeners.forEach((listener) => listener())

let renderServerSide: () => unknown = () => {}

const replaceState = window.history.replaceState.bind(window.history)
window.history.replaceState = (...parameters) => {
    replaceState(...parameters)
    notifyUrlListeners()
}

const pushState = window.history.pushState.bind(window.history)
window.history.pushState = (...parameters) => {
    pushState(...parameters)
    notifyUrlListeners()
}

window.addEventListener('popstate', notifyUrlListeners)

export const router = {
    push: vi.fn((url: string) => {
        window.history.pushState(null, '', url)
        renderServerSide()
    }),
    // Wie im App Router ändert sich die Adresse erst, wenn die Antwort des Servers da ist.
    replace: vi.fn((url: string) => {
        setTimeout(() => {
            window.history.replaceState(null, '', url)
            renderServerSide()
        }, 100)
    }),
    refresh: vi.fn(() => {
        renderServerSide()
    }),
}

export function setServerSideRender(render: () => unknown) {
    renderServerSide = render
}

export const useRouter = () => router

function subscribe(listener: () => void) {
    urlListeners.add(listener)
    return () => urlListeners.delete(listener)
}

export function useSearchParams() {
    const search = useSyncExternalStore(subscribe, () => window.location.search)
    return new URLSearchParams(search)
}

export function redirect(url: string): never {
    throw new Error(`redirect ${url}`)
}
