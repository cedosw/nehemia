import { useEffect } from 'react'
import { AppState } from 'react-native'

export function useOnAppActive(onActive: () => void) {
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (appState) => {
            if (appState === 'active') onActive()
        })
        return () => subscription.remove()
    }, [onActive])
}
