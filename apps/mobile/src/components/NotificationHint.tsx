import { Linking } from 'react-native'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { useNotificationPermission } from '@/notifications/useNotificationPermission'

export function NotificationHint({ deviceToken }: { deviceToken: string }) {
    const { permission, ask } = useNotificationPermission(deviceToken)

    if (permission === undefined || permission === 'granted') return null

    const action =
        permission === 'askable'
            ? { label: 'Benachrichtigungen erlauben', run: ask }
            : { label: 'Systemeinstellungen öffnen', run: () => Linking.openSettings() }

    return (
        <Card className="border-warnung bg-warnung">
            <Text variant="h2" className="text-warnung-foreground">
                Benachrichtigungen sind aus
            </Text>
            <Text className="text-warnung-foreground">Du wirst auf diesem Gerät nicht an Abfragen erinnert.</Text>
            <Button variant="outline" onPress={() => void action.run()}>
                <Text>{action.label}</Text>
            </Button>
        </Card>
    )
}
