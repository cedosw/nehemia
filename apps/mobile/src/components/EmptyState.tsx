import { View } from 'react-native'
import { Text } from '@/components/ui/text'

export function EmptyState({ children }: { children: string }) {
    return (
        <View className="items-center px-4 py-10">
            <Text className="text-center text-muted-foreground">{children}</Text>
        </View>
    )
}
