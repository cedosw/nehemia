import { CancelButton, type PageProps, SubmitButton } from './shared'

export default function DeleteCredential({ kcContext, i18n, Template }: PageProps<'delete-credential.ftl'>) {
    const { url, credentialLabel } = kcContext
    const { msg } = i18n
    // Ohne Bezeichnung liefert Keycloak die Art des Eintrags.
    const name = credentialLabel === 'otp' ? 'Authenticator-App' : credentialLabel

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={false} displayMessage={false} headerNode={msg('deleteCredentialTitle', name)}>
            <p>{msg('deleteCredentialMessage', name)}</p>
            <form action={url.loginAction} method="post" className="space-y-2">
                <SubmitButton name="accept" variant="destructive">
                    {msg('doConfirmDelete')}
                </SubmitButton>
                <CancelButton>{msg('doCancel')}</CancelButton>
            </form>
        </Template>
    )
}
