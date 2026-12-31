// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import drawings from '@repo/design-tokens/drawings'
import { describe, expect, it } from 'vitest'
import { type DrawingToken, drawingFillClass } from '@repo/ui/lib/drawingFillClass'

const themeCss = readFileSync(createRequire(import.meta.url).resolve('@repo/design-tokens/theme.css'), 'utf8')
const rootBlock = /:root \{([^}]*)\}/.exec(themeCss)![1]
const tokens = new Map([...rootBlock.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]))
const colorTokens = [...themeCss.matchAll(/--color-([\w-]+):/g)].map(([, name]) => name)

type Theme = 'light' | 'dark'

function colorOf(token: string, theme: Theme): string | undefined {
    const value = tokens.get(token) ?? ''
    const reference = /^var\(--([\w-]+)\)$/.exec(value)?.[1]
    if (reference) return colorOf(reference, theme)
    const pair = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/.exec(value)
    return pair?.[theme === 'light' ? 1 : 2]
}

function composite(color: string, opacity: number, backdrop: string) {
    const channels = [1, 3, 5].map((start) => {
        const [over, under] = [color, backdrop].map((hex) => parseInt(hex.slice(start, start + 2), 16))
        return Math.round(opacity * over + (1 - opacity) * under)
            .toString(16)
            .padStart(2, '0')
    })
    return `#${channels.join('')}`
}

function luminance(color: string) {
    const [red, green, blue] = [1, 3, 5].map((start) => {
        const channel = parseInt(color.slice(start, start + 2), 16) / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(first: string, second: string) {
    const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
    return (lighter + 0.05) / (darker + 0.05)
}

const answerTexts = ['verfuegbar-ja-foreground', 'verfuegbar-wenn-noetig-foreground', 'verfuegbar-nein-foreground']

const textOnSurface: [surface: string, texts: string[]][] = [
    ['background', ['foreground', 'muted-foreground', 'primary', 'destructive', 'akzent', ...answerTexts]],
    ['card', ['card-foreground', 'foreground', 'muted-foreground', 'primary', 'destructive', 'akzent', 'warnung-foreground', 'erfolg-foreground', ...answerTexts]],
    ['popover', ['popover-foreground', 'muted-foreground', 'warnung-foreground']],
    ['primary', ['primary-foreground']],
    ['destructive', ['primary-foreground']],
    ['secondary', ['secondary-foreground', 'muted-foreground']],
    ['muted', ['foreground', 'muted-foreground']],
    ['accent', ['accent-foreground', 'foreground', 'muted-foreground', ...answerTexts]],
    ['saarwasser', ['foreground', 'muted-foreground', 'primary']],
    ['sidebar', ['sidebar-foreground']],
    ['sidebar-primary', ['sidebar-primary-foreground']],
    ['sidebar-accent', ['sidebar-accent-foreground']],
    ['linde', ['linde-foreground', 'foreground']],
    ['erfolg', ['erfolg-foreground']],
    ['sandstein', ['foreground']],
    ['ocker', ['foreground']],
    ['verfuegbar-ja', ['verfuegbar-ja-foreground']],
    ['verfuegbar-wenn-noetig', ['verfuegbar-wenn-noetig-foreground']],
    ['verfuegbar-nein', ['verfuegbar-nein-foreground']],
    ['warnung', ['warnung-foreground']],
    ...['salbei', 'himmel', 'ton', 'honig', 'flieder', 'rose', 'lagune', 'stein'].map(
        (color): [string, string[]] => [`veranstaltungsart-${color}`, [`veranstaltungsart-${color}-foreground`]],
    ),
]

const pairs = textOnSurface.flatMap(([surface, texts]) => texts.map((text) => ({ surface, text })))

const translucentSurfaces: [surface: string, opacity: number, text: string, backdrops: string[]][] = [
    ['destructive', 0.1, 'destructive', ['background', 'card', 'popover']],
    ['destructive', 0.2, 'destructive', ['background', 'card', 'popover']],
    ['destructive', 0.9, 'primary-foreground', ['background', 'card', 'popover']],
    ['primary', 0.9, 'primary-foreground', ['background', 'card', 'popover', 'saarwasser']],
]

const translucentPairs = translucentSurfaces.flatMap(([surface, opacity, text, backdrops]) =>
    backdrops.map((backdrop) => ({ surface, opacity, text, backdrop })),
)

describe('Designtokens', () => {
    it.each(colorTokens)('--%s hat einen hellen und einen dunklen Wert', (token) => {
        expect(colorOf(token, 'light')).toBeDefined()
        expect(colorOf(token, 'dark')).toBeDefined()
    })

    describe.each<Theme>(['light', 'dark'])('Theme %s', (theme) => {
        it.each(pairs)('$text auf $surface hat mindestens 4,5:1 Kontrast', ({ surface, text }) => {
            expect(contrast(colorOf(text, theme)!, colorOf(surface, theme)!)).toBeGreaterThanOrEqual(4.5)
        })

        it.each(translucentPairs)('$text auf $surface mit Deckkraft $opacity über $backdrop hat mindestens 4,5:1 Kontrast', ({ surface, opacity, text, backdrop }) => {
            const blended = composite(colorOf(surface, theme)!, opacity, colorOf(backdrop, theme)!)

            expect(contrast(colorOf(text, theme)!, blended)).toBeGreaterThanOrEqual(4.5)
        })
    })

    it('nennt in den Zeichnungen nur Farb-Tokens', () => {
        const { gate, gateSmall, cityWall } = drawings
        const tokenNames = [gate, gateSmall].flatMap((drawing) => [...drawing.arches, ...drawing.rects].map((shape) => shape.color))

        const drawnTokens = [...tokenNames, cityWall.stone.color, cityWall.gate.color]
        expect(colorTokens).toEqual(expect.arrayContaining(drawnTokens))
        expect(drawnTokens.filter((token) => drawingFillClass(token as DrawingToken) === undefined)).toEqual([])
    })
})
