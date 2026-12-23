import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library'
import '@/test/preloadRoutes'
import { problem, requests, respondTo } from '@/test/fakeApi'
import { loadStoredDevice, saveStoredDevice } from '@/binding/storedDevice'

const anna = { firstName: 'Anna', lastName: 'Muster' }
const ben = { firstName: 'Ben', lastName: 'Beispiel' }
const annasDevice = { deviceToken: 'device.anna', ...anna }

function renderApp(initialUrl = '/') {
    return renderRouter('./src/app', { initialUrl })
}

function answerAsPeople() {
    respondTo('GET', '/api/v1/me', ({ bearerToken }) => {
        if (bearerToken === 'link-anna' || bearerToken === 'device.anna') return { status: 200, body: anna }
        if (bearerToken === 'link-ben' || bearerToken === 'device.ben') return { status: 200, body: ben }
        return problem(401, 'LINK_UNGUELTIG')
    })
    respondTo('POST', '/api/v1/me/devices', ({ bearerToken }) => ({
        status: 200,
        body: { deviceId: 'd1', deviceToken: bearerToken === 'link-ben' ? 'device.ben' : 'device.anna' },
    }))
    respondTo('DELETE', '/api/v1/me/devices/current', { status: 200, body: { isRevoked: true } })
    respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [] })
}

async function pastedLink(link: string) {
    await fireEvent.press(screen.getByText('Link einfügen'))
    await fireEvent.changeText(screen.getByLabelText('Persönlicher Link'), link)
    await fireEvent.press(screen.getByText('Mit diesem Link verbinden'))
}

describe('Startbildschirm ohne Bindung', () => {
    it('erklärt die App und bietet QR-Code und Link an', async () => {
        await renderApp()

        expect(await screen.findByText('QR-Code scannen')).toBeOnTheScreen()
        expect(screen.getByText('Link einfügen')).toBeOnTheScreen()
        expect(screen.getByText(/persönlichen Link/)).toBeOnTheScreen()
    })

    it('lehnt Text ab, der kein persönlicher Link ist', async () => {
        await renderApp()
        await screen.findByText('Link einfügen')

        await pastedLink('hallo')

        expect(await screen.findByText('Das ist kein persönlicher Link von Nehemia.')).toBeOnTheScreen()
        expect(requests).toEqual([])
    })
})

describe('Gerät binden', () => {
    it('bindet das Gerät über den eingefügten Link und bleibt nach dem Neustart angemeldet', async () => {
        answerAsPeople()
        const firstStart = await renderApp()
        await screen.findByText('Link einfügen')

        await pastedLink('https://nehemia.example.org/l/link-anna')

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        const binding = requests.find((request) => request.method === 'POST')
        expect(binding?.bearerToken).toBe('link-anna')
        expect(binding?.body).toEqual({ name: expect.any(String) })
        expect(await loadStoredDevice()).toEqual(annasDevice)

        await firstStart.unmount()
        requests.length = 0
        await renderApp()

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(requests.map((request) => request.method)).not.toContain('POST')
    })

    it('bindet das Gerät beim Öffnen des Links in der App', async () => {
        answerAsPeople()

        await renderApp('/l/link-anna')

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(await loadStoredDevice()).toEqual(annasDevice)
    })

    it('nennt den Grund, wenn der Link nicht mehr gilt', async () => {
        answerAsPeople()

        await renderApp('/l/widerrufen')

        expect(await screen.findByText('Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.')).toBeOnTheScreen()
        expect(await loadStoredDevice()).toBeUndefined()
    })
})

describe('Gerät auf einen anderen Mitarbeiter umstellen', () => {
    it('fragt nach, meldet das alte Gerät ab und bindet neu', async () => {
        answerAsPeople()
        await saveStoredDevice(annasDevice)

        await renderApp('/l/link-ben')

        expect(await screen.findByText('Gerät auf Ben Beispiel umstellen?')).toBeOnTheScreen()
        await fireEvent.press(screen.getByText('Umstellen'))

        expect(await screen.findByText('Hallo Ben')).toBeOnTheScreen()
        const signOut = requests.find((request) => request.method === 'DELETE')
        expect(signOut?.bearerToken).toBe('device.anna')
        const binding = requests.find((request) => request.method === 'POST')
        expect(binding?.bearerToken).toBe('link-ben')
        expect(await loadStoredDevice()).toEqual({ deviceToken: 'device.ben', ...ben })
    })

    it('lässt das Gerät unverändert, wenn die Rückfrage abgebrochen wird', async () => {
        answerAsPeople()
        await saveStoredDevice(annasDevice)

        await renderApp('/l/link-ben')
        await screen.findByText('Gerät auf Ben Beispiel umstellen?')
        await fireEvent.press(screen.getByText('Abbrechen'))

        expect(await screen.findByText('Hallo Anna')).toBeOnTheScreen()
        expect(requests.filter((request) => request.path === '/api/v1/me').map((request) => request.method)).toEqual(['GET', 'GET'])
        expect(await loadStoredDevice()).toEqual(annasDevice)
    })
})

describe('Umstellen, wenn das neue Binden scheitert', () => {
    it('vergisst das bereits abgemeldete alte Gerät', async () => {
        answerAsPeople()
        respondTo('POST', '/api/v1/me/devices', problem(500, 'INTERNER_FEHLER'))
        await saveStoredDevice(annasDevice)

        await renderApp('/l/link-ben')
        await fireEvent.press(await screen.findByText('Umstellen'))

        expect(await screen.findByText('Das Gerät ist nicht verbunden')).toBeOnTheScreen()
        expect(requests.filter((request) => request.method !== 'PUT').map((request) => request.method)).toEqual(['GET', 'GET', 'DELETE', 'POST'])
        expect(await loadStoredDevice()).toBeUndefined()
    })
})

describe('Abmelden', () => {
    it('widerruft das Gerät und führt zum Startbildschirm', async () => {
        answerAsPeople()
        await saveStoredDevice(annasDevice)
        await renderApp('/einstellungen')
        expect(await screen.findByText('Anna Muster')).toBeOnTheScreen()

        await fireEvent.press(screen.getByText('Abmelden'))
        expect(await screen.findByText('Dieses Gerät abmelden?')).toBeOnTheScreen()
        await fireEvent.press(screen.getAllByText('Abmelden').at(-1)!)

        expect(await screen.findByText('QR-Code scannen')).toBeOnTheScreen()
        const signOut = requests.find((request) => request.method === 'DELETE')
        expect(signOut?.path).toBe('/api/v1/me/devices/current')
        expect(signOut?.bearerToken).toBe('device.anna')
        expect(await loadStoredDevice()).toBeUndefined()
    })

    it('bleibt angemeldet, wenn das Abmelden am Netz scheitert', async () => {
        answerAsPeople()
        respondTo('DELETE', '/api/v1/me/devices/current', { status: 503 })
        await saveStoredDevice(annasDevice)
        await renderApp('/einstellungen')
        await screen.findByText('Anna Muster')

        await fireEvent.press(screen.getByText('Abmelden'))
        await fireEvent.press((await screen.findAllByText('Abmelden')).at(-1)!)

        expect(await screen.findByText('Das hat nicht geklappt. Versuch es später noch einmal.')).toBeOnTheScreen()
        expect(await loadStoredDevice()).toEqual(annasDevice)
    })
})

describe('Widerrufenes Gerät', () => {
    it('löscht den Token und zeigt den Startbildschirm mit Hinweis', async () => {
        respondTo('GET', '/api/v1/me', problem(401, 'GERAET_UNGUELTIG'))
        await saveStoredDevice(annasDevice)

        await renderApp()

        expect(await screen.findByText(/nicht mehr angemeldet/)).toBeOnTheScreen()
        expect(screen.getByText('QR-Code scannen')).toBeOnTheScreen()
        await waitFor(async () => expect(await loadStoredDevice()).toBeUndefined())
    })
})
