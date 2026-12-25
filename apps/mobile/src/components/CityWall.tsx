import drawings from '@repo/design-tokens/drawings'
import { View } from 'react-native'
import Svg, { Defs, G, Mask } from 'react-native-svg'
import { drawingFillClass } from '@/components/ui/drawingFill'
import { GateStones } from '@/components/ui/gateStones'
import { OpeningMask } from '@/components/ui/openingMask'
import { FillRect } from '@/components/ui/tokenSvg'

const { viewBox, stone, stones, gateOpening, gate } = drawings.cityWall
const maskId = 'mauer-mit-tor'
// Zahlen statt „100%“: iOS rechnet Prozentwerte einer Maske gegen die Größe der Ansicht statt gegen die viewBox
const [, , viewBoxWidth, viewBoxHeight] = viewBox.split(' ').map(Number)

export function CityWall({ width, height }: { width: number; height: number }) {
    return (
        <View testID="stadtmauer" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
            <Svg width={width} height={height} viewBox={viewBox}>
                <Defs>
                    <Mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={viewBoxWidth} height={viewBoxHeight}>
                        <OpeningMask viewBox={viewBox} opening={gateOpening} />
                    </Mask>
                </Defs>
                <G mask={`url(#${maskId})`}>
                    {stones.map(({ x, y, opacity }) => (
                        <FillRect key={`${x} ${y}`} x={x} y={y} width={stone.width} height={stone.height} rx={stone.radius} fillOpacity={opacity} className={drawingFillClass(stone.color)} />
                    ))}
                </G>
                <G transform={gate.transform} opacity={gate.opacity}>
                    <GateStones stoneColor={gate.color} />
                </G>
            </Svg>
        </View>
    )
}
