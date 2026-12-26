import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque'
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import '../../global.css'
import { AppearanceProvider } from '@/appearance/AppearanceProvider'
import { BindingProvider } from '@/binding/BindingProvider'
import { AppBackground } from '@/components/ui/appBackground'
import { PushNotifications } from '@/notifications/PushNotifications'

export default function RootLayout() {
    const [fontsLoaded] = useFonts({
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        BricolageGrotesque_600SemiBold,
        BricolageGrotesque_800ExtraBold,
    })
    if (!fontsLoaded) return null
    return (
        <AppearanceProvider>
            <BindingProvider>
                <StatusBar style="auto" />
                <AppBackground>
                    <Stack screenOptions={{ headerShown: false }} />
                </AppBackground>
                <PushNotifications />
            </BindingProvider>
        </AppearanceProvider>
    )
}
