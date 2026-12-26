import { View } from 'react-native'
import type { Theme } from '@/appearance/storedTheme'
import { ChoicePill } from '@/components/ChoicePill'
import { Text } from '@/components/ui/text'

const options: { theme: Theme; label: string }[] = [
    { theme: 'system', label: 'System' },
    { theme: 'light', label: 'Hell' },
    { theme: 'dark', label: 'Dunkel' },
]

export function ThemeChoice({ value, onChange }: { value: Theme; onChange: (theme: Theme) => void }) {
    return (
        <View role="radiogroup" aria-label="Darstellung" className="gap-2">
            <Text variant="muted">Darstellung</Text>
            <View className="flex-row flex-wrap gap-2">
                {options.map(({ theme, label }) => (
                    <ChoicePill key={theme} label={label} isChecked={value === theme} onPress={() => onChange(theme)} />
                ))}
            </View>
        </View>
    )
}
