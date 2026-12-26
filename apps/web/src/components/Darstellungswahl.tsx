'use client'

import { useSyncExternalStore } from 'react'
import { type Theme, ThemeChoice } from '@repo/ui/components/ThemeChoice'
import { rememberTheme } from '@/theme/rememberTheme'
import { chooseTheme, subscribeToTheme, themeOfPage } from '@/theme/theme'

const keepCookieSetByBrowser = () => {}

export function Darstellungswahl({ initialTheme, optionsClassName }: { initialTheme: Theme; optionsClassName?: string }) {
    const theme = useSyncExternalStore(subscribeToTheme, themeOfPage, () => initialTheme)
    const choose = (chosen: Theme) => {
        chooseTheme(chosen)
        rememberTheme(chosen).catch(keepCookieSetByBrowser)
    }
    return <ThemeChoice value={theme} onChange={choose} optionsClassName={optionsClassName} />
}
