import { styled } from 'react-native-css'
import { G, Path, Rect } from 'react-native-svg'

// SVG nimmt Farben nur als Prop, react-native-css reicht sie aus Klassen wie fill-primary dorthin durch
const FillPath = styled(Path, { className: { target: false, nativeStyleMapping: { fill: 'fill' } } })
const FillRect = styled(Rect, { className: { target: false, nativeStyleMapping: { fill: 'fill' } } })
const FillGroup = styled(G, { className: { target: false, nativeStyleMapping: { fill: 'fill' } } })
const StrokePath = styled(Path, { className: { target: false, nativeStyleMapping: { stroke: 'stroke' } } })

export { FillGroup, FillPath, FillRect, StrokePath }
