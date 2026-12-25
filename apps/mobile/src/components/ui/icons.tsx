import Svg from 'react-native-svg'
import { StrokePath } from '@/components/ui/tokenSvg'

const paths = {
    chevronRight: 'm9 6 6 6-6 6',
    chevronLeft: 'm15 6-6 6 6 6',
    check: 'M20 6 9 17l-5-5',
}

function Icon({ name, size = 22, className }: { name: keyof typeof paths; size?: number; className: string }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <StrokePath d={paths[name]} className={className} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    )
}

export { Icon }
