/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tokenColor } from '@repo/design-tokens/tokenColor'
import appConfig from '../../app.config'

const themeCss = readFileSync(join(__dirname, '../../../../packages/design-tokens/theme.css'), 'utf8')

function valueInThemeCss(tokenName: string) {
    return new RegExp(`--${tokenName}:\\s*([^;]+);`).exec(themeCss)?.[1]
}

describe('Farben in app.config.ts', () => {
    it('liest die Werte aus theme.css statt sie zu wiederholen', () => {
        expect(tokenColor('background')).toBe(valueInThemeCss('background'))
        expect(tokenColor('primary')).toBe(valueInThemeCss('primary'))
    })

    it('nutzt Papierweiß für Splash und Hintergrund, FeG-Blau für das Adaptive Icon', () => {
        const splashPlugin = appConfig.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen')

        expect(appConfig.backgroundColor).toBe(valueInThemeCss('background'))
        expect(appConfig.android?.adaptiveIcon?.backgroundColor).toBe(valueInThemeCss('primary'))
        expect(Array.isArray(splashPlugin) && splashPlugin[1].backgroundColor).toBe(valueInThemeCss('background'))
    })

    it('meldet einen Token, der keine Hex-Farbe ist', () => {
        expect(() => tokenColor('gibt-es-nicht')).toThrow('gibt-es-nicht')
    })
})
