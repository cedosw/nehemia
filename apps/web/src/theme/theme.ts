import type { Theme } from '@repo/ui/components/ThemeChoice'

export const themeCookieName = 'theme'
export const longestCookieLifetimeInSeconds = 400 * 24 * 60 * 60

export function themeFromCookieValue(value: string | undefined): Theme {
    return value === 'light' || value === 'dark' ? value : 'system'
}

export function themeAttribute(theme: Theme) {
    return theme === 'system' ? undefined : theme
}

export function themeInBrowser(): Theme {
    const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(`${themeCookieName}=`))
    return themeFromCookieValue(cookie?.slice(themeCookieName.length + 1))
}

const listeners = new Set<() => void>()

export function subscribeToTheme(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function chooseTheme(theme: Theme) {
    const attribute = themeAttribute(theme)
    const lifetime = attribute ? longestCookieLifetimeInSeconds : 0
    document.cookie = `${themeCookieName}=${attribute ?? ''}; Path=/; Max-Age=${lifetime}; SameSite=Lax`
    if (attribute) {
        document.documentElement.dataset.theme = attribute
    } else {
        delete document.documentElement.dataset.theme
    }
    listeners.forEach((listener) => listener())
}
