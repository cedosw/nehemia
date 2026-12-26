import { ChoicePill } from '@repo/ui/components/ChoicePill'
import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { fieldError, type PageProps, SubmitButton } from './shared'

export default function LoginOtp({ kcContext, i18n, Template }: PageProps<'login-otp.ftl'>) {
    const { otpLogin, url, messagesPerField } = kcContext
    const { msg, msgStr } = i18n
    const error = messagesPerField.get('totp')

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={false} displayMessage={!error} headerNode={msg('loginAccountTitle')}>
            <form action={url.loginAction} method="post" noValidate className="space-y-4">
                {otpLogin.userOtpCredentials.length > 1 && (
                    <fieldset className="flex flex-wrap gap-2">
                        <legend className="mb-1 text-sm font-medium">{msg('loginTotpDeviceName')}</legend>
                        {otpLogin.userOtpCredentials.map((credential) => (
                            <ChoicePill
                                key={credential.id}
                                type="radio"
                                name="selectedCredentialId"
                                value={credential.id}
                                defaultChecked={credential.id === otpLogin.selectedCredentialId}
                            >
                                {credential.userLabel}
                            </ChoicePill>
                        ))}
                    </fieldset>
                )}
                <Field label={msgStr('loginOtpOneTime')} error={fieldError(error)}>
                    <Input name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus />
                </Field>
                <SubmitButton name="login">{msg('doLogIn')}</SubmitButton>
            </form>
        </Template>
    )
}
