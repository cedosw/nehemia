import { Pressable, View } from 'react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'

export function ChoicePill({ label, isChecked, onPress }: { label: string; isChecked: boolean; onPress: () => void }) {
    return (
        <Pressable
            role="radio"
            aria-checked={isChecked}
            aria-label={label}
            className={cn('min-h-11 flex-row items-center gap-2 rounded-full border border-input bg-card px-4', isChecked && 'border-primary bg-linde')}
            onPress={onPress}
        >
            <View className={cn('size-4 items-center justify-center rounded-full border-2 border-input', isChecked && 'border-primary')}>
                {isChecked && <View className="size-2 rounded-full bg-primary" />}
            </View>
            <Text>{label}</Text>
        </Pressable>
    )
}
