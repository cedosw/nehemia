import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { describe, expect, it } from 'vitest'
import { Navigation } from './Navigation'

function renderNavigation(pathname = '/abfragen') {
    render(
        <PathnameContext.Provider value={pathname}>
            <Navigation userName="Test Planer" theme="system" signOutAction={async () => {}} />
        </PathnameContext.Provider>
    )
}

const menuButton = () => screen.getByRole('button', { name: 'Menü' })

async function openMenu() {
    fireEvent.click(menuButton())
    return screen.findByRole('dialog', { name: 'Menü' })
}

const expectMenuClosed = () =>
    waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(menuButton().getAttribute('aria-expanded')).toBe('false')
    })

describe('Navigation', () => {
    it('zeigt den Namen des angemeldeten Nutzers', () => {
        renderNavigation()

        expect(screen.getByText('Test Planer')).toBeDefined()
    })

    it('führt mit dem Namen in der Kopfleiste zu „Mein Zugang“', () => {
        renderNavigation()

        expect(screen.getByRole('link', { name: 'Test Planer, Mein Zugang' }).getAttribute('href')).toBe('/mein-zugang')
    })

    it('verlinkt die Planer-Seiten', () => {
        renderNavigation()

        const links = screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])

        expect(links).toEqual([
            ['Abfragen', '/abfragen'],
            ['Veranstaltungen', '/veranstaltungen'],
            ['Personen', '/personen'],
            ['Bereiche', '/bereiche'],
            ['Test Planer', '/mein-zugang'],
        ])
    })

    it('bietet Abmelden an', () => {
        renderNavigation()

        expect(screen.getByRole('button', { name: 'Abmelden' })).toBeDefined()
    })

    it('öffnet und schließt das Menü über den Menüknopf', async () => {
        renderNavigation()
        expect(menuButton().getAttribute('aria-expanded')).toBe('false')

        await openMenu()
        expect(menuButton().getAttribute('aria-expanded')).toBe('true')

        fireEvent.click(menuButton())
        await expectMenuClosed()
    })

    it('zeigt im Menü alle Links, den Namen und Abmelden', async () => {
        renderNavigation()

        const menu = within(await openMenu())

        expect(menu.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
            ['Abfragen', '/abfragen'],
            ['Veranstaltungen', '/veranstaltungen'],
            ['Personen', '/personen'],
            ['Bereiche', '/bereiche'],
            ['Mein Zugang', '/mein-zugang'],
        ])
        expect(menu.getByText('Test Planer')).toBeDefined()
        expect(menu.getByRole('button', { name: 'Abmelden' })).toBeDefined()
    })

    it('bietet die Darstellung in der Kopfleiste und im Menü an', async () => {
        renderNavigation()

        fireEvent.click(screen.getByRole('button', { name: 'Darstellung' }))
        const themeMenu = within(await screen.findByRole('dialog', { name: 'Darstellung' }))
        expect(themeMenu.getByRole('group', { name: 'Darstellung' })).toBeDefined()
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

        expect(within(await openMenu()).getByRole('group', { name: 'Darstellung' })).toBeDefined()
    })

    it('markiert im Menü die aktuelle Seite', async () => {
        renderNavigation('/personen/neu')

        const menu = within(await openMenu())

        const current = menu.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page')
        expect(current.map((link) => link.textContent)).toEqual(['Personen'])
    })

    it('schließt das Menü mit Escape', async () => {
        renderNavigation()
        const menu = await openMenu()

        fireEvent.keyDown(menu, { key: 'Escape' })

        await expectMenuClosed()
    })

    it('schließt das Menü beim Tippen daneben', async () => {
        renderNavigation()
        await openMenu()

        fireEvent.pointerDown(document.body, { pointerType: 'touch' })
        fireEvent.mouseDown(document.body)
        fireEvent.pointerUp(document.body, { pointerType: 'touch' })
        fireEvent.mouseUp(document.body)
        fireEvent.click(document.body)

        await expectMenuClosed()
    })

    it('schließt das Menü beim Wählen eines Links', async () => {
        renderNavigation()
        const menu = within(await openMenu())

        fireEvent.click(menu.getByRole('link', { name: 'Personen' }))

        await expectMenuClosed()
    })
})
