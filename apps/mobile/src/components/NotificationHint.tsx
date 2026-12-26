import { Linking } from 'react-native'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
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
        <Notice variant="warnung">
            <Text className="font-sans-semibold">Benachrichtigungen sind aus</Text>
            <Text>Du wirst auf diesem Gerät nicht an Abfragen erinnert.</Text>
            <Button variant="outline" onPress={() => void action.run()}>
                <Text>{action.label}</Text>
            </Button>
        </Notice>
    )
}
