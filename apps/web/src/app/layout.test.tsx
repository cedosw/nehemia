// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RootLayout, { generateViewport } from './layout'

let themeCookie: string | undefined

vi.mock('next/headers', () => ({
    cookies: async () => ({ get: (name: string) => (name === 'theme' && themeCookie !== undefined ? { name, value: themeCookie } : undefined) }),
}))
vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'inter' }), Bricolage_Grotesque: () => ({ variable: 'bricolage' }) }))
vi.stubEnv('THEME_COLOR_LIGHT', '#eeeeee')
vi.stubEnv('THEME_COLOR_DARK', '#111111')

async function deliveredHtmlTag() {
    const html = renderToStaticMarkup(await RootLayout({ children: null, params: Promise.resolve({}) }))
    return /<html[^>]*>/.exec(html)![0]
}

const bothThemeColors = [
    { media: '(prefers-color-scheme: light)', color: '#eeeeee' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
]

beforeEach(() => {
    themeCookie = undefined
})

describe('Ausgeliefertes HTML', () => {
    it.each([
        ['light', '#eeeeee'],
        ['dark', '#111111'],
    ])('enthält beim Cookie „%s“ schon das gewählte Theme samt theme-color', async (theme, color) => {
        themeCookie = theme

        expect(await deliveredHtmlTag()).toContain(`data-theme="${theme}"`)
        expect(await generateViewport()).toEqual({ themeColor: color })
    })

    it.each([undefined, '', 'blau', 'system'])('überlässt beim Cookie-Wert %j die Wahl dem Gerät', async (value) => {
        themeCookie = value

        expect(await deliveredHtmlTag()).not.toContain('data-theme')
        expect(await generateViewport()).toEqual({ themeColor: bothThemeColors })
    })
})

// jsdom rechnet weder light-dark() noch Media Queries, deshalb prüft der Test die Regeln, die das Attribut auswertet
describe('Stylesheet zum gewählten Theme', () => {
    const globalsCss = readFileSync(createRequire(import.meta.url).resolve('@repo/ui/styles/globals.css'), 'utf8')

    it.each([
        ['html', 'light dark'],
        ['html\\[data-theme="light"\\]', 'light'],
        ['html\\[data-theme="dark"\\]', 'dark'],
    ])('setzt für %s das color-scheme „%s“', (selector, scheme) => {
        expect(globalsCss).toMatch(new RegExp(`${selector} \\{[^}]*color-scheme: ${scheme};`))
    })
})
