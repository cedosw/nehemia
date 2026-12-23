import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { reportThisDevicePush } from '@/api/deviceApi'
import { notificationPermission, prepareNotificationChannel, requestNotificationPermission } from '@/notifications/permission'

async function expoPushToken() {
    try {
        await prepareNotificationChannel()
        const projectId: string | undefined = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId
        return (await Notifications.getExpoPushTokenAsync({ projectId })).data
    } catch (error) {
        console.warn('Kein Expo-Push-Token', error)
        return undefined
    }
}

async function report(deviceToken: string) {
    if ((await notificationPermission()) !== 'granted') {
        await reportThisDevicePush(deviceToken, { expoPushToken: null, isPushAllowed: false })
        return
    }
    const token = await expoPushToken()
    // Ohne Token würde die Meldung den bereits bei Nehemia gespeicherten löschen.
    if (token !== undefined) await reportThisDevicePush(deviceToken, { expoPushToken: token, isPushAllowed: true })
}

let previousReport: Promise<void> = Promise.resolve()

// Nacheinander, damit eine ältere Meldung nie eine neuere überschreibt.
export function reportPushState(deviceToken: string) {
    previousReport = previousReport.then(() => report(deviceToken)).catch((error) => console.warn('Meldung zu Benachrichtigungen gescheitert', error))
    return previousReport
}

export async function askForNotifications(deviceToken: string) {
    try {
        await requestNotificationPermission()
    } catch (error) {
        console.warn('Systemabfrage für Benachrichtigungen gescheitert', error)
    }
    void reportPushState(deviceToken)
}
