import { View } from 'react-native'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import type { SaveStatus } from '@/availability/useAutosave'

export function SaveNotice({ status }: { status: SaveStatus | undefined }) {
    if (status?.state !== 'failed') return null
    return (
        <View role="alert" className="gap-2">
            <Text variant="destructive">Nicht gespeichert: {status.message}</Text>
            {status.canRetry && (
                <Button variant="outline" onPress={status.retry}>
                    <Text>Erneut versuchen</Text>
                </Button>
            )}
        </View>
    )
}
