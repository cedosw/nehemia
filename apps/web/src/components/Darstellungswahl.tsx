'use client'

import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { type Theme, ThemeChoice } from '@repo/ui/components/ThemeChoice'
import { chooseTheme, subscribeToTheme, themeInBrowser } from '@/theme/theme'

export function Darstellungswahl({ initialTheme, className }: { initialTheme: Theme; className?: string }) {
    const router = useRouter()
    const theme = useSyncExternalStore(subscribeToTheme, themeInBrowser, () => initialTheme)
    const choose = (chosen: Theme) => {
        chooseTheme(chosen)
        // Die theme-color-Angaben im head setzt nur der Server
        router.refresh()
    }
    return <ThemeChoice value={theme} onChange={choose} className={className} />
}
