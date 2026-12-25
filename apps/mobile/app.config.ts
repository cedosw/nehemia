import type { ExpoConfig } from 'expo/config'
import { tokenColor } from '@repo/design-tokens/tokenColor'

const webUrl = new URL(process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3000')
const appId = 'de.fegsb.nehemia'
const easProjectId = process.env.EAS_PROJECT_ID
const background = tokenColor('background')
const saarwasser = tokenColor('saarwasser')
const splashImage = './assets/splash-icon.png'

const config: ExpoConfig = {
    name: 'Nehemia',
    slug: 'nehemia',
    version: '0.1.0',
    scheme: 'nehemia',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    extra: { background, ...(easProjectId && { eas: { projectId: easProjectId } }) },
    backgroundColor: background.light,
    ios: {
        bundleIdentifier: appId,
        icon: { light: './assets/icon.png', dark: './assets/icon-dark.png' },
        supportsTablet: true,
        associatedDomains: [`applinks:${webUrl.host}`],
    },
    android: {
        package: appId,
        googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
        adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: saarwasser.light },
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
        ['expo-notifications', { defaultChannel: 'default' }],
        ['expo-camera', { cameraPermission: 'Nehemia braucht die Kamera, um den QR-Code mit deinem persönlichen Link zu scannen.' }],
        [
            'expo-splash-screen',
            { image: splashImage, imageWidth: 160, backgroundColor: background.light, dark: { image: './assets/splash-icon-dark.png', backgroundColor: background.dark } },
        ],
    ],
}

export default config
