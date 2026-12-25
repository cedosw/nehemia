/**
 * @jest-environment node
 */
import { spawnSync } from 'node:child_process'
import { tokenColor } from '@repo/design-tokens/tokenColor'

type Rule = { d?: unknown[]; m?: unknown[] }
type StyleSheet = { s: [className: string, rules: Rule[]][] }

const darkMode = ['=', 'prefers-color-scheme', 'dark']

// Der Compiler läuft in einem eigenen Prozess, weil Jest die ES-Module von Tailwind nicht lädt
function compileGlobalCss() {
    const { stdout, stderr, status } = spawnSync('node', ['src/test/compileGlobalCss.cjs'], { cwd: process.cwd(), encoding: 'utf8' })
    if (status !== 0) throw new Error(stderr)
    return JSON.parse(stdout) as StyleSheet
}

describe('Dunkles Theme in der App', () => {
    let styleSheet: StyleSheet

    beforeAll(() => {
        styleSheet = compileGlobalCss()
    }, 30_000)

    function declarations(className: string, isDark: boolean) {
        const rules = styleSheet.s.find(([name]) => name === className)?.[1] ?? []
        return rules.filter((rule) => (rule.m !== undefined) === isDark).map((rule) => ({ values: rule.d, media: rule.m }))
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
