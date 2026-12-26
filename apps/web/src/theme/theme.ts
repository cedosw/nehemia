import type { Theme } from '@repo/ui/components/ThemeChoice'

export const themeCookieName = 'theme'
// 400 Tage sind der Höchstwert der Browser
export const themeCookieAttributes = { path: '/', maxAge: 400 * 24 * 60 * 60, sameSite: 'lax' } as const

export function toTheme(value: string | undefined): Theme {
    return value === 'light' || value === 'dark' ? value : 'system'
}

export function themeAttribute(theme: Theme) {
    return theme === 'system' ? undefined : theme
}

// Nicht aus dem Cookie, den ein anderer Tab ändern kann, ohne dass diese Seite es zeigt
export function themeOfPage(): Theme {
    return toTheme(document.documentElement.dataset.theme)
}

const listeners = new Set<() => void>()

export function subscribeToTheme(listener: () => void) {
    // Zusätzlich zum Observer, weil er asynchron meldet und das angeklickte Optionsfeld bis dahin zurückspringt
    listeners.add(listener)
    const themeAttributeObserver = new MutationObserver(listener)
    themeAttributeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => {
        listeners.delete(listener)
        themeAttributeObserver.disconnect()
    }
}

export function chooseTheme(theme: Theme) {
    const attribute = themeAttribute(theme)
    const { path, maxAge, sameSite } = themeCookieAttributes
    document.cookie = `${themeCookieName}=${attribute ?? ''}; Path=${path}; Max-Age=${attribute ? maxAge : 0}; SameSite=${sameSite}`
    if (attribute) {
        document.documentElement.dataset.theme = attribute
    } else {
        delete document.documentElement.dataset.theme
    }
    listeners.forEach((listener) => listener())
}
