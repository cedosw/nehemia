import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { Screen } from '@/components/Screen'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'
import { requestNotificationPermission } from '@/notifications/permission'
import { reportPushState } from '@/notifications/reportPushState'

export function NotificationPermissionScreen() {
    const router = useRouter()
    const { state } = useBinding()
    const [isAsking, setIsAsking] = useState(false)

    if (state.status === 'loading') return null
    if (state.status !== 'bound') return <Redirect href="/" />

    async function ask(deviceToken: string) {
        setIsAsking(true)
        try {
            await requestNotificationPermission()
            void reportPushState(deviceToken)
        } finally {
            router.replace('/')
        }
    }

    const { deviceToken } = state.device
    return (
        <Screen>
            <Text variant="h1">Damit du an Abfragen erinnert wirst</Text>
            <Text>Nehemia benachrichtigt dich, wenn es eine neue Abfrage gibt, und erinnert dich vor der Frist. Dafür fragt dein Handy jetzt, ob Nehemia das darf.</Text>
            <Button disabled={isAsking} onPress={() => void ask(deviceToken)}>
                <Text>Weiter</Text>
            </Button>
        </Screen>
    )
}
