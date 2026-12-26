import Svg from 'react-native-svg'
import { StrokePath } from '@/components/ui/tokenSvg'

const paths = {
    chevronRight: 'm9 6 6 6-6 6',
    chevronLeft: 'm15 6-6 6 6 6',
    check: 'M20 6 9 17l-5-5',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 16v-4M12 8h.01',
    circleAlert: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 8v4M12 16h.01',
    triangleAlert: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01',
}

function Icon({ name, size = 22, className }: { name: keyof typeof paths; size?: number; className: string }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <StrokePath d={paths[name]} className={className} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    )
}

export { Icon }
