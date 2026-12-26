import { DeviceEventEmitter } from 'react-native'

type ColorScheme = 'light' | 'dark'

let deviceScheme: ColorScheme = 'light'
let appOverride: ColorScheme | undefined

const effectiveScheme = () => appOverride ?? deviceScheme
const announceChange = () => DeviceEventEmitter.emit('appearanceChanged', { colorScheme: effectiveScheme() })

export function setDeviceScheme(scheme: ColorScheme) {
    deviceScheme = scheme
    announceChange()
}

// Wie beim Neustart: Die Vorgabe der App lebt nur so lange wie ihr Prozess
export function forgetAppOverride() {
    appOverride = undefined
    announceChange()
}

export function resetFakeAppearance() {
    deviceScheme = 'light'
    forgetAppOverride()
}

export function fakeAppearanceModule() {
    return {
        __esModule: true,
        default: {
            getColorScheme: () => effectiveScheme(),
            setColorScheme: (scheme: string) => {
                appOverride = scheme === 'light' || scheme === 'dark' ? scheme : undefined
                announceChange()
            },
            addListener: () => {},
            removeListeners: () => {},
        },
    }
}
