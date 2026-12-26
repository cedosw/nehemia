'use client'

import { useSyncExternalStore } from 'react'
import { type Theme, ThemeChoice } from '@repo/ui/components/ThemeChoice'
import { rememberTheme } from '@/theme/rememberTheme'
import { chooseTheme, subscribeToTheme, themeInBrowser } from '@/theme/theme'

export function Darstellungswahl({ initialTheme, optionsClassName }: { initialTheme: Theme; optionsClassName?: string }) {
    const theme = useSyncExternalStore(subscribeToTheme, themeInBrowser, () => initialTheme)
    const choose = (chosen: Theme) => {
        chooseTheme(chosen)
        void rememberTheme(chosen)
    }
    return <ThemeChoice value={theme} onChange={choose} optionsClassName={optionsClassName} />
}
