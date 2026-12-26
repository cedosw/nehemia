import { View } from 'react-native'
import { Text } from '@/components/ui/text'

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
    const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
    return (
        <View className="flex-row flex-wrap items-center gap-2.5">
            <View aria-hidden className="h-2 w-[84px] overflow-hidden rounded-full bg-saarwasser">
                <View className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </View>
            <Text className="font-sans-medium text-sm">{label}</Text>
        </View>
    )
}
