import { useCallback, useEffect, useState } from 'react'
import { useOnAppActive } from '@/lib/useOnAppActive'
import { notificationPermission, type NotificationPermission } from '@/notifications/permission'
import { askForNotifications } from '@/notifications/reportPushState'

export function useNotificationPermission(deviceToken: string) {
    const [permission, setPermission] = useState<NotificationPermission>()

    const read = useCallback(() => void notificationPermission().then(setPermission), [])
    useEffect(read, [read])
    useOnAppActive(read)

    const ask = useCallback(async () => {
        await askForNotifications(deviceToken)
        read()
    }, [deviceToken, read])

    return { permission, ask }
}
