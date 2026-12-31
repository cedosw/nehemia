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

export const router = {
    push: vi.fn((url: string) => {
        window.history.pushState(null, '', url)
        notifyUrlListeners()
        renderServerSide()
    }),
    replace: vi.fn((url: string) => {
        window.history.replaceState(null, '', url)
        renderServerSide()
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
