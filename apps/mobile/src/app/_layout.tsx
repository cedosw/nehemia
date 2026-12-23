import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter'
import { SourceSerif4_600SemiBold } from '@expo-google-fonts/source-serif-4'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import '../../global.css'
import { BindingProvider } from '@/binding/BindingProvider'
import { PushNotifications } from '@/notifications/PushNotifications'

export default function RootLayout() {
    const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SourceSerif4_600SemiBold })
    if (!fontsLoaded) return null
    return (
        <BindingProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }} />
            <PushNotifications />
        </BindingProvider>
    )
}
