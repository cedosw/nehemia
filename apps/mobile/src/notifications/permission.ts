import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { Platform } from 'react-native'

export type NotificationPermission = 'granted' | 'askable' | 'blocked'

function toPermission({ granted, canAskAgain }: { granted: boolean; canAskAgain: boolean }): NotificationPermission {
    if (granted) return 'granted'
    return canAskAgain ? 'askable' : 'blocked'
}

export async function prepareNotificationChannel() {
    if (Platform.OS !== 'android') return
    await Notifications.setNotificationChannelAsync('default', { name: 'Abfragen', importance: AndroidImportance.HIGH })
}

export async function notificationPermission() {
    return toPermission(await Notifications.getPermissionsAsync())
}

export async function requestNotificationPermission() {
    // Ab Android 13 erscheint die Systemabfrage erst, wenn es einen Kanal gibt.
    await prepareNotificationChannel()
    return toPermission(await Notifications.requestPermissionsAsync())
}
