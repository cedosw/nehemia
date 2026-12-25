/**
 * @jest-environment node
 */
import { tokenColor } from '@repo/design-tokens/tokenColor'
import { compiledStyleSheet } from '@/test/compiledStyleSheet'

const darkMode = ['=', 'prefers-color-scheme', 'dark']

describe('Dunkles Theme in der App', () => {
    let styleSheet: ReturnType<typeof compiledStyleSheet>

    beforeAll(() => {
        styleSheet = compiledStyleSheet()
    }, 30_000)

    function declarations(className: string, isDark: boolean) {
        return styleSheet.rulesFor(className).filter((rule) => (rule.m !== undefined) === isDark).map((rule) => ({ values: rule.d, media: rule.m }))
    }

    it.each([
        ['bg-background', 'background'],
        ['bg-primary', 'primary'],
    ])('nutzt für %s im dunklen Theme den dunklen Wert', (className, token) => {
        expect(declarations(className, false)).toEqual([{ values: [{ backgroundColor: tokenColor(token).light }], media: undefined }])
        expect(declarations(className, true)).toEqual([{ values: [{ backgroundColor: tokenColor(token).dark }], media: [darkMode] }])
    })

    it.each([
        ['fill-mauer', 'fill', 'mauer'],
        ['stroke-primary', 'stroke', 'primary'],
    ])('färbt auch die Zeichnungen: %s wechselt mit dem Theme', (className, property, token) => {
        expect(declarations(className, true)).toContainEqual({ values: [[tokenColor(token).dark, [property]]], media: [darkMode] })
    })

    it('folgt auch bei Tokens, die auf andere Tokens verweisen', () => {
        expect(declarations('text-card-foreground', true)).toContainEqual({ values: [{ color: tokenColor('foreground').dark }], media: [darkMode] })
    })
})
