import * as SecureStore from 'expo-secure-store'

export type Theme = 'system' | 'light' | 'dark'

const storageKey = 'nehemia.theme'

export async function loadStoredTheme(): Promise<Theme> {
    const stored = await SecureStore.getItemAsync(storageKey)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
}

export function saveStoredTheme(theme: Theme) {
    return theme === 'system' ? SecureStore.deleteItemAsync(storageKey) : SecureStore.setItemAsync(storageKey, theme)
}
