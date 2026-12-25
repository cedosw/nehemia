import drawings from '@repo/design-tokens/drawings'
import { View } from 'react-native'
import Svg from 'react-native-svg'
import { GateStones } from '@/components/ui/gateStones'
import { Text } from '@/components/ui/text'

export function Logo() {
    return (
        <View accessible role="img" aria-label="Nehemia" className="flex-row items-baseline gap-px self-start">
            <Svg width={16} height={16} viewBox={drawings.gate.viewBox}>
                <GateStones />
            </Svg>
            <Text aria-hidden className="font-heading-extrabold text-[26px] leading-8">
                ehemia
            </Text>
        </View>
    )
}
