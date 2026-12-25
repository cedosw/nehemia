import { Path, Rect } from 'react-native-svg'

// Weiß und Schwarz sind hier keine Farben der Oberfläche, sondern „sichtbar“ und „ausgespart“ der Maske
function OpeningMask({ viewBox, opening }: { viewBox: string; opening: string }) {
    const [x, y, width, height] = viewBox.split(' ').map(Number)
    return (
        <>
            <Rect x={x} y={y} width={width} height={height} fill="white" />
            <Path d={opening} fill="black" />
        </>
    )
}

export { OpeningMask }
