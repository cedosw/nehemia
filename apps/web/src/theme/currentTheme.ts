import { cookies } from 'next/headers'
import { themeCookieName, themeFromCookieValue } from './theme'

export async function currentTheme() {
    return themeFromCookieValue((await cookies()).get(themeCookieName)?.value)
}
