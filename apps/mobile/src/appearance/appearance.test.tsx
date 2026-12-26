import { fireEvent, renderRouter, screen } from 'expo-router/testing-library'
import * as SecureStore from 'expo-secure-store'
import { Appearance } from 'react-native'
import '@/test/preloadRoutes'
import { forgetAppOverride, setDeviceScheme } from '@/test/fakeAppearance'
import { respondTo } from '@/test/fakeApi'
import { saveStoredDevice } from '@/binding/storedDevice'

const anna = { firstName: 'Anna', lastName: 'Muster' }

beforeEach(async () => {
    respondTo('GET', '/api/v1/me', { status: 200, body: anna })
    respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [] })
    respondTo('PUT', '/api/v1/me/devices/current', { status: 200, body: {} })
    respondTo('DELETE', '/api/v1/me/devices/current', { status: 200, body: { isRevoked: true } })
    await saveStoredDevice({ deviceToken: 'device.anna', ...anna })
})

async function openSettings() {
    const app = await renderRouter('./src/app', { initialUrl: '/einstellungen' })
    await screen.findByLabelText('Darstellung')
    return app
}

async function restartApp(app: Awaited<ReturnType<typeof openSettings>>) {
    await app.unmount()
    forgetAppOverride()
    return openSettings()
}

const choose = (label: string) => fireEvent.press(screen.getByRole('radio', { name: label }))
const expectChecked = (label: string) => expect(screen.getByRole('radio', { name: label })).toBeChecked()

describe('Darstellung', () => {
    it('folgt ohne Wahl dem Gerät, auch wenn es bei offener App wechselt', async () => {
        await openSettings()

        expectChecked('System')
        expect(Appearance.getColorScheme()).toBe('light')

        setDeviceScheme('dark')
        expect(Appearance.getColorScheme()).toBe('dark')
    })

    it.each([
        ['Dunkel', 'dark', 'light'],
        ['Hell', 'light', 'dark'],
    ] as const)('zeigt mit „%s“ das Theme %s, auch wenn das Gerät %s eingestellt ist', async (label, chosen, device) => {
        setDeviceScheme(device)
        await openSettings()

        await choose(label)

        expectChecked(label)
        expect(Appearance.getColorScheme()).toBe(chosen)
    })

    it('behält die Wahl über einen Neustart', async () => {
        const app = await openSettings()
        await choose('Dunkel')

        await restartApp(app)

        expectChecked('Dunkel')
        expect(Appearance.getColorScheme()).toBe('dark')
    })

    it('hebt die Wahl mit „System“ wieder auf, auch über einen Neustart', async () => {
        const app = await openSettings()
        await choose('Dunkel')

        await choose('System')
        expect(Appearance.getColorScheme()).toBe('light')

        await restartApp(app)
        expectChecked('System')
        setDeviceScheme('dark')
        expect(Appearance.getColorScheme()).toBe('dark')
    })

    it('wendet die Wahl auch an, wenn sie sich nicht speichern lässt', async () => {
        await openSettings()
        const save = jest.spyOn(SecureStore, 'setItemAsync').mockRejectedValue(new Error('SecureStore nicht verfügbar'))

        await choose('Dunkel')

        expectChecked('Dunkel')
        expect(Appearance.getColorScheme()).toBe('dark')
        save.mockRestore()
    })

    it('behält die Wahl nach dem Abmelden', async () => {
        const app = await openSettings()
        await choose('Dunkel')
        await fireEvent.press(screen.getByRole('button', { name: 'Abmelden' }))
        await fireEvent.press(screen.getAllByRole('button', { name: 'Abmelden' }).at(-1)!)
        await screen.findByText('QR-Code scannen')

        await app.unmount()
        forgetAppOverride()
        await renderRouter('./src/app', { initialUrl: '/' })

        await screen.findByText('QR-Code scannen')
        expect(Appearance.getColorScheme()).toBe('dark')
    })
})
