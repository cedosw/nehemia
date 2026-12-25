/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tokenColor } from '@repo/design-tokens/tokenColor'
import appConfig from '../../app.config'

const themeCss = readFileSync(join(__dirname, '../../../../packages/design-tokens/theme.css'), 'utf8')

function valuesInThemeCss(tokenName: string) {
    const [, light, dark] = new RegExp(`--${tokenName}: light-dark\\((#\\w+), (#\\w+)\\);`).exec(themeCss) ?? []
    return { light, dark }
}

describe('Farben in app.config.ts', () => {
    it('liest den hellen und den dunklen Wert aus theme.css statt sie zu wiederholen', () => {
        expect(tokenColor('background')).toEqual({ light: '#f7f4ee', dark: '#151b1d' })
        expect(tokenColor('background')).toEqual(valuesInThemeCss('background'))
        expect(tokenColor('primary')).toEqual(valuesInThemeCss('primary'))
    })

    it('nutzt den Hintergrund beider Themes für Splash und Fenster, die Aktionsfarbe für das Adaptive Icon', () => {
        const background = valuesInThemeCss('background')
        const splashPlugin = appConfig.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen')

        expect(appConfig.userInterfaceStyle).toBe('automatic')
        expect(appConfig.backgroundColor).toBe(background.light)
        expect(appConfig.extra?.background).toEqual(background)
        expect(appConfig.android?.adaptiveIcon?.backgroundColor).toBe(valuesInThemeCss('primary').light)
        expect(Array.isArray(splashPlugin) && splashPlugin[1]).toMatchObject({ backgroundColor: background.light, dark: { backgroundColor: background.dark } })
    })

    it('meldet einen Token, der keine Hex-Farbe ist', () => {
        expect(() => tokenColor('gibt-es-nicht')).toThrow('gibt-es-nicht')
    })
})
