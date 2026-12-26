import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Theme } from '@repo/ui/components/ThemeChoice'
import { themeOfPage } from '@/theme/theme'
import { Darstellungswahl } from './Darstellungswahl'

const serverCookies = { set: vi.fn(), delete: vi.fn() }
vi.mock('next/headers', () => ({ cookies: async () => serverCookies }))

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })
const chosenOnPage = () => document.documentElement.dataset.theme

afterEach(() => {
    document.cookie = 'theme=; Max-Age=0; Path=/'
    delete document.documentElement.dataset.theme
    serverCookies.set.mockClear()
    serverCookies.delete.mockClear()
})

describe('Darstellungswahl', () => {
    it('steht ohne Wahl auf „System“ und legt kein Theme fest', () => {
        render(<Darstellungswahl initialTheme="system" />)

        expect(radio('System').checked).toBe(true)
        expect(chosenOnPage()).toBeUndefined()
    })

    it.each<[string, Theme]>([
        ['Hell', 'light'],
        ['Dunkel', 'dark'],
    ])('legt mit „%s“ das Theme der Seite sofort fest und merkt es sich', async (label, theme) => {
        render(<Darstellungswahl initialTheme="system" />)

        fireEvent.click(radio(label))

        expect(radio(label).checked).toBe(true)
        expect(chosenOnPage()).toBe(theme)
        expect(themeOfPage()).toBe(theme)
        await waitFor(() => expect(serverCookies.set).toHaveBeenCalledWith('theme', theme, { path: '/', maxAge: 400 * 24 * 60 * 60, sameSite: 'lax' }))
    })

    it('zeigt nach dem Neuladen die gemerkte Wahl', () => {
        document.documentElement.dataset.theme = 'dark'

        render(<Darstellungswahl initialTheme="dark" />)

        expect(radio('Dunkel').checked).toBe(true)
    })

    it('hebt die Wahl mit „System“ wieder auf', async () => {
        render(<Darstellungswahl initialTheme="system" />)
        fireEvent.click(radio('Dunkel'))

        fireEvent.click(radio('System'))

        expect(radio('System').checked).toBe(true)
        expect(chosenOnPage()).toBeUndefined()
        expect(document.cookie).not.toContain('theme=')
        await waitFor(() => expect(serverCookies.delete).toHaveBeenCalledWith('theme'))
    })

    it('richtet sich nach der Seite, wenn ein anderer Tab inzwischen anders gewählt hat', () => {
        document.cookie = 'theme=dark; Path=/'
        document.documentElement.dataset.theme = 'light'
        render(<Darstellungswahl initialTheme="light" />)
        expect(radio('Hell').checked).toBe(true)

        fireEvent.click(radio('Dunkel'))

        expect(chosenOnPage()).toBe('dark')
    })

    it('folgt, wenn die Seite mit einem anderen Theme neu ausgeliefert wird', async () => {
        render(<Darstellungswahl initialTheme="system" />)

        document.documentElement.dataset.theme = 'dark'

        await waitFor(() => expect(radio('Dunkel').checked).toBe(true))
    })

    it('behält die Wahl, wenn der Server sie nicht merken kann', async () => {
        serverCookies.set.mockImplementationOnce(() => {
            throw new Error('offline')
        })
        render(<Darstellungswahl initialTheme="system" />)

        fireEvent.click(radio('Dunkel'))

        await waitFor(() => expect(serverCookies.set).toHaveBeenCalled())
        expect(radio('Dunkel').checked).toBe(true)
        expect(chosenOnPage()).toBe('dark')
    })

    it('hält zwei Stellen auf derselben Seite gleich', () => {
        render(
            <>
                <Darstellungswahl initialTheme="system" />
                <Darstellungswahl initialTheme="system" />
            </>
        )

        fireEvent.click(screen.getAllByRole('radio', { name: 'Hell' })[0])

        expect(screen.getAllByRole<HTMLInputElement>('radio', { name: 'Hell' }).map((input) => input.checked)).toEqual([true, true])
    })
})
