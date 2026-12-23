import type { ExpoConfig } from 'expo/config'
import { tokenColor } from '@repo/design-tokens/tokenColor'

const webUrl = new URL(process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3000')
const appId = 'de.fegsb.nehemia'
const easProjectId = process.env.EAS_PROJECT_ID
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
    extra: easProjectId ? { eas: { projectId: easProjectId } } : {},
    backgroundColor: splashBackground,
    ios: {
        bundleIdentifier: appId,
        supportsTablet: true,
        associatedDomains: [`applinks:${webUrl.host}`],
    },
    android: {
        package: appId,
        googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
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
        ['expo-notifications', { defaultChannel: 'default' }],
        ['expo-camera', { cameraPermission: 'Nehemia braucht die Kamera, um den QR-Code mit deinem persönlichen Link zu scannen.' }],
        ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: splashBackground }],
    ],
}

export default config
