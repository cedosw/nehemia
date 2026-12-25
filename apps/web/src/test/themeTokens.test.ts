// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import drawings from '@repo/design-tokens/drawings'
import { describe, expect, it } from 'vitest'

const themeCss = readFileSync(createRequire(import.meta.url).resolve('@repo/design-tokens/theme.css'), 'utf8')
const rootBlock = /:root \{([^}]*)\}/.exec(themeCss)![1]
const tokens = new Map([...rootBlock.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]))
const colorTokens = [...themeCss.matchAll(/--color-([\w-]+):/g)].map(([, name]) => name)

type Theme = 'hell' | 'dunkel'

function colorOf(token: string, theme: Theme): string | undefined {
    const value = tokens.get(token) ?? ''
    const reference = /^var\(--([\w-]+)\)$/.exec(value)?.[1]
    if (reference) return colorOf(reference, theme)
    const pair = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/.exec(value)
    return pair?.[theme === 'hell' ? 1 : 2]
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

const textOnSurface: [surface: string, texts: string[]][] = [
    ['background', ['foreground', 'muted-foreground', 'primary', 'destructive', 'akzent']],
    ['card', ['card-foreground', 'foreground', 'muted-foreground', 'primary', 'destructive', 'akzent']],
    ['popover', ['popover-foreground', 'muted-foreground']],
    ['primary', ['primary-foreground']],
    ['destructive', ['primary-foreground']],
    ['secondary', ['secondary-foreground', 'muted-foreground']],
    ['muted', ['foreground', 'muted-foreground']],
    ['accent', ['accent-foreground', 'foreground']],
    ['saarwasser', ['foreground', 'muted-foreground', 'primary']],
    ['sidebar', ['sidebar-foreground']],
    ['sidebar-primary', ['sidebar-primary-foreground']],
    ['sidebar-accent', ['sidebar-accent-foreground']],
    ['linde', ['linde-foreground']],
    ['sandstein', ['foreground']],
    ['ocker', ['foreground']],
    ['verfuegbar-ja', ['verfuegbar-ja-foreground']],
    ['verfuegbar-wenn-noetig', ['verfuegbar-wenn-noetig-foreground']],
    ['verfuegbar-nein', ['verfuegbar-nein-foreground']],
    ['warnung', ['warnung-foreground']],
]

const pairs = textOnSurface.flatMap(([surface, texts]) => texts.map((text) => ({ surface, text })))

describe('Designtokens', () => {
    it.each(colorTokens)('--%s hat einen hellen und einen dunklen Wert', (token) => {
        expect(colorOf(token, 'hell')).toBeDefined()
        expect(colorOf(token, 'dunkel')).toBeDefined()
    })

    describe.each<Theme>(['hell', 'dunkel'])('Theme %s', (theme) => {
        it.each(pairs)('$text auf $surface hat mindestens 4,5:1 Kontrast', ({ surface, text }) => {
            expect(contrast(colorOf(text, theme)!, colorOf(surface, theme)!)).toBeGreaterThanOrEqual(4.5)
        })
    })

    it('nennt in den Zeichnungen nur Farb-Tokens', () => {
        const { gate, gateSmall, cityWall } = drawings
        const roles = [gate, gateSmall].flatMap((drawing) => [...drawing.arches, ...drawing.rects].map((shape) => shape.color))

        expect(colorTokens).toEqual(expect.arrayContaining([...roles, cityWall.stone.color, cityWall.gate.color]))
    })
})
