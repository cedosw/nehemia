import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { Appearance } from 'react-native'
import { loadStoredTheme, saveStoredTheme, type Theme } from '@/appearance/storedTheme'

const ThemeContext = createContext<{ theme: Theme; chooseTheme: (theme: Theme) => void } | undefined>(undefined)

function applyTheme(theme: Theme) {
    Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme)
}

const keepChoiceUntilRestart = () => {}

// Rendert erst mit gelesener Wahl, sonst erscheint die App kurz im Theme des Geräts
export function AppearanceProvider({ children }: PropsWithChildren) {
    const [theme, setTheme] = useState<Theme>()

    useEffect(() => {
        void loadStoredTheme()
            .catch((): Theme => 'system')
            .then((stored) => {
                applyTheme(stored)
                setTheme(stored)
            })
    }, [])

    function chooseTheme(chosen: Theme) {
        applyTheme(chosen)
        setTheme(chosen)
        saveStoredTheme(chosen).catch(keepChoiceUntilRestart)
    }

    return theme === undefined ? null : <ThemeContext.Provider value={{ theme, chooseTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
    const context = useContext(ThemeContext)
    if (!context) throw new Error('useTheme braucht den AppearanceProvider')
    return context
}
