'use server'

import { cookies } from 'next/headers'
import type { Theme } from '@repo/ui/components/ThemeChoice'
import { themeCookieAttributes, themeCookieName, toTheme } from './theme'

// Safari behält im Browser gesetzte Cookies nur 7 Tage, deshalb setzt ihn zusätzlich der Server
export async function rememberTheme(theme: Theme) {
    const cookieStore = await cookies()
    const chosen = toTheme(theme)
    if (chosen === 'system') {
        cookieStore.delete(themeCookieName)
    } else {
        cookieStore.set(themeCookieName, chosen, themeCookieAttributes)
    }
}
