import Constants from 'expo-constants'
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import * as SystemUI from 'expo-system-ui'
import { useEffect, type PropsWithChildren } from 'react'
import { useColorScheme } from 'react-native'

// Fenster und Navigation liegen außerhalb der Tailwind-Klassen, die Werte kommen deshalb über app.config.ts aus theme.css
function AppBackground({ children }: PropsWithChildren) {
    const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
    const background: string | undefined = Constants.expoConfig?.extra?.background?.[scheme]
    const baseTheme = scheme === 'dark' ? DarkTheme : DefaultTheme

    useEffect(() => {
        if (background !== undefined) void SystemUI.setBackgroundColorAsync(background)
    }, [background])

    return <ThemeProvider value={{ ...baseTheme, colors: { ...baseTheme.colors, background: background ?? baseTheme.colors.background } }}>{children}</ThemeProvider>
}

export { AppBackground }
