import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useBinding } from '@/binding/BindingProvider'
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

    useEffect(() => {
        if (deviceToken === undefined) return
        void reportPushState(deviceToken)
        const subscription = AppState.addEventListener('change', (appState) => {
            if (appState === 'active') void reportPushState(deviceToken)
        })
        return () => subscription.remove()
    }, [deviceToken])

    useEffect(() => {
        if (!tapped || state.status === 'loading') return
        Notifications.clearLastNotificationResponse()
        const requestId = availabilityRequestIdOf(tapped.notification.request.content.data)
        if (requestId !== undefined && deviceToken !== undefined) {
            router.push({ pathname: '/abfrage/[id]', params: { id: requestId } })
        }
    }, [tapped, state.status, deviceToken, router])

    return null
}
