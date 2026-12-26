import { cookies } from 'next/headers'
import { themeCookieName, toTheme } from './theme'

export async function currentTheme() {
    return toTheme((await cookies()).get(themeCookieName)?.value)
}
