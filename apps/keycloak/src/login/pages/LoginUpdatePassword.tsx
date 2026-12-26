import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { CancelButton, fieldError, LogoutOtherSessions, type PageProps, SubmitButton } from './shared'

export default function LoginUpdatePassword({ kcContext, i18n, Template }: PageProps<'login-update-password.ftl'>) {
    const { url, messagesPerField, isAppInitiatedAction } = kcContext
    const { msg, msgStr } = i18n
    const focusesConfirmation = !messagesPerField.existsError('password') && messagesPerField.existsError('password-confirm')

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            displayMessage={!messagesPerField.existsError('password', 'password-confirm')}
            headerNode={msg('updatePasswordTitle')}
        >
            <form action={url.loginAction} method="post" noValidate className="space-y-4">
                <Field label={msgStr('passwordNew')} error={fieldError(messagesPerField.get('password'))}>
                    <Input name="password-new" type="password" autoComplete="new-password" autoFocus={!focusesConfirmation} />
                </Field>
                <Field label={msgStr('passwordConfirm')} error={fieldError(messagesPerField.get('password-confirm'))}>
                    <Input name="password-confirm" type="password" autoComplete="new-password" autoFocus={focusesConfirmation} />
                </Field>
                <LogoutOtherSessions label={msg('logoutOtherSessions')} />
                <div className="space-y-2">
                    <SubmitButton>{msg('doSavePassword')}</SubmitButton>
                    {isAppInitiatedAction && <CancelButton>{msg('doCancel')}</CancelButton>}
                </div>
            </form>
        </Template>
    )
}
