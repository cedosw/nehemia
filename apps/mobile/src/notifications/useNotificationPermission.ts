import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { notificationPermission, requestNotificationPermission, type NotificationPermission } from '@/notifications/permission'

export function useNotificationPermission() {
    const [permission, setPermission] = useState<NotificationPermission>()

    useEffect(() => {
        const read = () => void notificationPermission().then(setPermission)
        read()
        const subscription = AppState.addEventListener('change', (appState) => {
            if (appState === 'active') read()
        })
        return () => subscription.remove()
    }, [])

    const request = useCallback(async () => setPermission(await requestNotificationPermission()), [])

    return { permission, request }
}
