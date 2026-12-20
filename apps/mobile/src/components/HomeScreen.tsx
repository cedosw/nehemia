import { useRouter } from 'expo-router'
import { Screen } from '@/components/Screen'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import type { StoredDevice } from '@/binding/storedDevice'

export function HomeScreen({ device }: { device: StoredDevice }) {
    const router = useRouter()
    return (
        <Screen>
            <Text variant="h1">Hallo {device.firstName}</Text>
            <Text variant="muted">Deine Termine erscheinen hier.</Text>
            <Button variant="outline" onPress={() => router.push('/einstellungen')}>
                <Text>Einstellungen</Text>
            </Button>
        </Screen>
    )
}
