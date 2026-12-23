import * as Notifications from 'expo-notifications'
import { usePathname, useRouter } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { useBinding } from '@/binding/BindingProvider'
import { useOnAppActive } from '@/lib/useOnAppActive'
import { reportPushState } from '@/notifications/reportPushState'

Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

function availabilityRequestIdOf(data: Record<string, unknown> | undefined) {
    return data?.type === 'availabilityRequest' && typeof data.requestId === 'string' ? data.requestId : undefined
}

export function PushNotifications() {
    const router = useRouter()
    const { state } = useBinding()
    const deviceToken = state.status === 'bound' ? state.device.deviceToken : undefined
    const tapped = Notifications.useLastNotificationResponse()
    const pathname = usePathname()

    const report = useCallback(() => {
        if (deviceToken !== undefined) void reportPushState(deviceToken)
    }, [deviceToken])
    useEffect(report, [report])
    useOnAppActive(report)

    useEffect(() => {
        if (!tapped || state.status === 'loading') return
        Notifications.clearLastNotificationResponse()
        const requestId = availabilityRequestIdOf(tapped.notification.request.content.data)
        if (requestId !== undefined && deviceToken !== undefined && pathname !== `/abfrage/${requestId}`) {
            router.push({ pathname: '/abfrage/[id]', params: { id: requestId } })
        }
    }, [tapped, state.status, deviceToken, pathname, router])

    return null
}
