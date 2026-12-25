import drawings from '@repo/design-tokens/drawings'
import { drawingFillClass } from '@/components/ui/drawingFill'

const gates = [drawings.gate, drawings.gateSmall]
const colorTokens = [...gates.flatMap(({ arches, rects }) => [...arches, ...rects].map(({ color }) => color)), drawings.cityWall.stone.color, drawings.cityWall.gate.color]

describe('Farben der Zeichnungen', () => {
    it.each([...new Set(colorTokens)])('kennt den Token %s aus drawings.json', (token) => {
        expect(drawingFillClass(token)).toBe(`fill-${token}`)
    })

    it('meldet einen unbekannten Token statt die Farbe wegzulassen', () => {
        expect(() => drawingFillClass('gibt-es-nicht')).toThrow('gibt-es-nicht')
    })
})
