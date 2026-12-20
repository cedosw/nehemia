import type { ExpoConfig } from 'expo/config'
import { tokenColor } from '@repo/design-tokens/tokenColor'

const webUrl = new URL(process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3000')
const appId = 'de.fegsb.nehemia'
const splashBackground = tokenColor('background')
const adaptiveIconBackground = tokenColor('primary')

const config: ExpoConfig = {
    name: 'Nehemia',
    slug: 'nehemia',
    version: '0.1.0',
    scheme: 'nehemia',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    backgroundColor: splashBackground,
    ios: {
        bundleIdentifier: appId,
        supportsTablet: true,
        associatedDomains: [`applinks:${webUrl.host}`],
    },
    android: {
        package: appId,
        adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: adaptiveIconBackground },
        intentFilters: [
            {
                action: 'VIEW',
                autoVerify: true,
                data: [{ scheme: webUrl.protocol.replace(':', ''), host: webUrl.host, pathPrefix: '/l/' }],
                category: ['BROWSABLE', 'DEFAULT'],
            },
        ],
    },
    plugins: [
        'expo-router',
        'expo-secure-store',
        ['expo-camera', { cameraPermission: 'Nehemia braucht die Kamera, um den QR-Code mit deinem persönlichen Link zu scannen.' }],
        ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: splashBackground }],
    ],
}

export default config
