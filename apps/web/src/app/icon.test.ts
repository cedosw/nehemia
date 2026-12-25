// @vitest-environment node
import { readFileSync } from 'node:fs'
import drawings from '@repo/design-tokens/drawings'
import { tokenColor } from '@repo/design-tokens/tokenColor'
import { describe, expect, it } from 'vitest'

const icon = readFileSync(new URL('./icon.svg', import.meta.url), 'utf8')
const [lightStyles, darkStyles] = icon.split('@media (prefers-color-scheme: dark)')
const shapes = [...drawings.gateSmall.arches, ...drawings.gateSmall.rects]
const usedTokens = [...new Set(shapes.map((shape) => shape.color))]

describe('Favicon', () => {
    it.each(usedTokens)('färbt %s in hell und dunkel wie das Token', (token) => {
        expect(lightStyles).toContain(`.${token} { fill: ${tokenColor(token).light} }`)
        expect(darkStyles).toContain(`.${token} { fill: ${tokenColor(token).dark} }`)
    })

    it('zeichnet das Tor klein', () => {
        const drawnArches = drawings.gateSmall.arches.map((arch) => `<path class="${arch.color}" d="${arch.d}"/>`)
        const drawnRects = drawings.gateSmall.rects.map((rect) => `<rect class="${rect.color}" x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}"/>`)

        for (const shape of [...drawnArches, ...drawnRects]) {
            expect(icon).toContain(shape)
        }
    })
})
