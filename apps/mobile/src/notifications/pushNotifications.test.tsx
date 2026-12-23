import * as Notifications from 'expo-notifications'
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library'
import { AppState, Linking } from 'react-native'
import '@/test/preloadRoutes'
import { requests, respondTo } from '@/test/fakeApi'
import { denied, notAskedYet, setPermission, tapNotification } from '@/test/fakeNotifications'
import { saveStoredDevice } from '@/binding/storedDevice'

const device = { deviceToken: 'device.anna', firstName: 'Anna', lastName: 'Muster' }
const explanation = 'Damit du an Abfragen erinnert wirst'
const request = {
    id: 'r1',
    title: 'Gottesdienste im Mai',
    deadline: '2026-04-26T12:00:00',
    ministryName: 'Musik',
    plannerName: 'Petra',
    generalComment: null,
    events: [],
}

function renderApp(initialUrl = '/') {
    return renderRouter('./src/app', { initialUrl })
}

function reports() {
    return requests.filter((recorded) => recorded.method === 'PUT' && recorded.path === '/api/v1/me/devices/current')
}

function returnToApp() {
    const listeners = jest.mocked(AppState.addEventListener).mock.calls.map(([, listener]) => listener)
    return act(async () => listeners.forEach((listener) => listener('active')))
}

beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener')
    respondTo('GET', '/api/v1/me', { status: 200, body: { firstName: 'Anna', lastName: 'Muster' } })
    respondTo('POST', '/api/v1/me/devices', { status: 200, body: { deviceId: 'd1', deviceToken: 'device.anna' } })
    respondTo('PUT', '/api/v1/me/devices/current', {
        status: 200,
        body: { id: 'd1', name: 'Handy', createdAt: '2026-01-01T10:00:00', lastSeenAt: '2026-01-01T10:00:00', isPushAllowed: true },
    })
    respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [] })
    respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: request })
})

afterEach(() => {
    jest.restoreAllMocks()
    jest.clearAllMocks()
})

describe('Erlaubnis nach dem Binden', () => {
    it('erklärt erst, wozu, fragt dann das System und meldet die Antwort', async () => {
        setPermission(notAskedYet)

        await renderApp('/l/link-anna')

        expect(await screen.findByText(explanation)).toBeOnTheScreen()
        expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled()

        await fireEvent.press(screen.getByText('Weiter'))

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1)
        await waitFor(() => expect(reports().at(-1)?.body).toEqual({ expoPushToken: 'ExponentPushToken[anna]', isPushAllowed: true }))
    })

    it('überspringt die Erklärung, wenn das System schon entschieden hat', async () => {
        await renderApp('/l/link-anna')

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(screen.queryByText(explanation)).not.toBeOnTheScreen()
    })
})

describe('Meldung an Nehemia', () => {
    it('meldet beim Start Push-Token und Erlaubnis', async () => {
        await saveStoredDevice(device)

        await renderApp()

        await waitFor(() => expect(reports()).toHaveLength(1))
        expect(reports()[0].bearerToken).toBe('device.anna')
        expect(reports()[0].body).toEqual({ expoPushToken: 'ExponentPushToken[anna]', isPushAllowed: true })
    })

    it('meldet beim nächsten Start, dass die Erlaubnis entzogen wurde', async () => {
        await saveStoredDevice(device)
        const firstStart = await renderApp()
        await waitFor(() => expect(reports()).toHaveLength(1))
        await firstStart.unmount()
        setPermission(denied)

        await renderApp()

        await waitFor(() => expect(reports()).toHaveLength(2))
        expect(reports()[1].body).toEqual({ expoPushToken: null, isPushAllowed: false })
    })

    it('meldet beim Zurückkehren in die App erneut', async () => {
        await saveStoredDevice(device)
        await renderApp()
        await waitFor(() => expect(reports()).toHaveLength(1))
        setPermission(denied)

        await returnToApp()

        await waitFor(() => expect(reports()).toHaveLength(2))
        expect(reports()[1].body).toEqual({ expoPushToken: null, isPushAllowed: false })
    })

    it('lässt den gemeldeten Token stehen, wenn gerade keiner zu bekommen ist', async () => {
        jest.mocked(Notifications.getExpoPushTokenAsync).mockRejectedValueOnce(new Error('offline'))
        await saveStoredDevice(device)

        await renderApp()
        await screen.findByText('Hallo Anna')
        await returnToApp()

        await waitFor(() => expect(reports()).toHaveLength(1))
        expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(2)
    })

    it('meldet ohne gebundenes Gerät nichts', async () => {
        await renderApp()

        expect(await screen.findByText('QR-Code scannen')).toBeOnTheScreen()
        expect(reports()).toEqual([])
    })
})

describe('Tipp auf eine Benachrichtigung', () => {
    it('öffnet die Abfrage', async () => {
        await saveStoredDevice(device)
        await renderApp()
        await screen.findByText('Hallo Anna')

        await act(async () => tapNotification({ type: 'availabilityRequest', requestId: 'r1' }))

        expect(await screen.findByText('Gottesdienste im Mai')).toBeOnTheScreen()
    })

    it('öffnet die bereits gezeigte Abfrage kein zweites Mal', async () => {
        await saveStoredDevice(device)
        await renderApp()
        await screen.findByText('Hallo Anna')

        await act(async () => tapNotification({ type: 'availabilityRequest', requestId: 'r1' }))
        await screen.findByText('Gottesdienste im Mai')
        await act(async () => tapNotification({ type: 'availabilityRequest', requestId: 'r1' }))
        await fireEvent.press(screen.getByText('Zurück'))

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(screen.queryByText('Gottesdienste im Mai')).not.toBeOnTheScreen()
    })

    it('öffnet die Abfrage auch, wenn die Benachrichtigung die App erst startet', async () => {
        await saveStoredDevice(device)
        tapNotification({ type: 'availabilityRequest', requestId: 'r1' })

        await renderApp()

        expect(await screen.findByText('Gottesdienste im Mai')).toBeOnTheScreen()
        expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled()
    })

    it('öffnet ohne gebundenes Gerät nichts', async () => {
        tapNotification({ type: 'availabilityRequest', requestId: 'r1' })

        await renderApp()

        expect(await screen.findByText('QR-Code scannen')).toBeOnTheScreen()
        expect(requests).toEqual([])
    })
})

describe('Einstellungen', () => {
    it('schweigt, solange Benachrichtigungen erlaubt sind', async () => {
        await saveStoredDevice(device)

        await renderApp('/einstellungen')

        expect(await screen.findByText('Anna Muster')).toBeOnTheScreen()
        expect(screen.queryByText('Benachrichtigungen sind aus')).not.toBeOnTheScreen()
    })

    it('führt ohne Erlaubnis in die Systemeinstellungen', async () => {
        const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue()
        setPermission(denied)
        await saveStoredDevice(device)

        await renderApp('/einstellungen')
        await fireEvent.press(await screen.findByText('Systemeinstellungen öffnen'))

        expect(screen.getByText('Benachrichtigungen sind aus')).toBeOnTheScreen()
        expect(openSettings).toHaveBeenCalled()
    })

    it('fragt das System direkt, wenn noch nie gefragt wurde', async () => {
        setPermission(notAskedYet)
        await saveStoredDevice(device)

        await renderApp('/einstellungen')
        await fireEvent.press(await screen.findByText('Benachrichtigungen erlauben'))

        await waitFor(() => expect(screen.queryByText('Benachrichtigungen sind aus')).not.toBeOnTheScreen())
        await waitFor(() => expect(reports().at(-1)?.body).toEqual({ expoPushToken: 'ExponentPushToken[anna]', isPushAllowed: true }))
    })
})
