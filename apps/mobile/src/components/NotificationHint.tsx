import { Linking } from 'react-native'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { reportPushState } from '@/notifications/reportPushState'
import { useNotificationPermission } from '@/notifications/useNotificationPermission'

export function NotificationHint({ deviceToken }: { deviceToken: string }) {
    const { permission, request } = useNotificationPermission()

    if (permission === undefined || permission === 'granted') return null

    async function allow() {
        await request()
        await reportPushState(deviceToken)
    }

    return (
        <Card className="border-warnung bg-warnung">
            <Text variant="h2" className="text-warnung-foreground">
                Benachrichtigungen sind aus
            </Text>
            <Text className="text-warnung-foreground">Du wirst auf diesem Gerät nicht an Abfragen erinnert.</Text>
            <Button variant="outline" onPress={() => void (permission === 'askable' ? allow() : Linking.openSettings())}>
                <Text>{permission === 'askable' ? 'Benachrichtigungen erlauben' : 'Systemeinstellungen öffnen'}</Text>
            </Button>
        </Card>
    )
}
