import { View } from 'react-native'
import type { ApiFailure } from '@/api/deviceApi'
import { messageFor } from '@/api/errorMessages'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'

export function LoadFailure({ failure, onRetry }: { failure: ApiFailure; onRetry: () => void }) {
    return (
        <View role="alert" className="gap-3">
            <Text variant="destructive">{messageFor(failure)}</Text>
            {failure.status === 0 && (
                <Button variant="outline" onPress={onRetry}>
                    <Text>Erneut versuchen</Text>
                </Button>
            )}
        </View>
    )
}
