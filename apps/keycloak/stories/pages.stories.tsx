import type { Meta, StoryObj } from '@storybook/react-vite'
import KcPage from '../src/login/KcPage'
import { fieldErrors, mockContext, type PageId } from './mocks'

const meta = { title: 'Anmeldeseite/Seiten', component: KcPage } satisfies Meta<typeof KcPage>

export default meta

type Story = StoryObj<typeof meta>

const page = (pageId: PageId, overrides: object = {}): Story => ({ args: { kcContext: mockContext(pageId, overrides) } })

export const Anmelden: Story = page('login.ftl')
export const AnmeldenFalschesPasswort: Story = page('login.ftl', {
    messagesPerField: fieldErrors({ username: 'E-Mail-Adresse oder Passwort ist falsch.' }),
})
export const PasswortVergessen: Story = page('login-reset-password.ftl')
export const NeuesPasswort: Story = page('login-update-password.ftl', { isAppInitiatedAction: true })
export const Hinweis: Story = page('info.ftl', {
    message: { type: 'success', summary: 'Dein Passwort wurde geändert.' },
    messageHeader: undefined,
    requiredActions: undefined,
    skipLink: false,
    pageRedirectUri: '#',
})
export const Fehler: Story = page('error.ftl', {
    message: { type: 'error', summary: 'Die Anmeldung hat zu lange gedauert. Bitte melde dich erneut an.' },
    client: { baseUrl: '#' },
})
export const SitzungAbgelaufen: Story = page('login-page-expired.ftl')
export const Abmelden: Story = page('logout-confirm.ftl')
export const ZweiterFaktor: Story = page('login-otp.ftl')
export const ZweitenFaktorEinrichten: Story = page('login-config-totp.ftl')
export const ZweitenFaktorEntfernen: Story = page('delete-credential.ftl', { credentialLabel: 'Mein Handy' })
export const Anmeldeverfahren: Story = page('select-authenticator.ftl')
