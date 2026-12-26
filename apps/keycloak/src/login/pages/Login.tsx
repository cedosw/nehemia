import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { useState } from 'react'
import { linkClassName } from '../classes'
import { fieldError, type PageProps, SubmitButton } from './shared'

const credentialsErrorId = 'input-error-credentials'

export default function Login({ kcContext, i18n, Template }: PageProps<'login.ftl'>) {
    const { realm, url, usernameHidden, login, auth, messagesPerField } = kcContext
    const { msg, msgStr } = i18n
    const [isSubmitting, setIsSubmitting] = useState(false)
    const error = messagesPerField.getFirstError('username', 'password')
    const invalid = error ? { 'aria-invalid': true, 'aria-describedby': credentialsErrorId } : {}
    const usernameLabel = !realm.loginWithEmailAllowed
        ? msgStr('username')
        : realm.registrationEmailAsUsername
          ? msgStr('email')
          : msgStr('usernameOrEmail')
    const errorText = error && <span id={credentialsErrorId}>{fieldError(error)}</span>

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            displayMessage={!error}
            headerNode={msg('loginAccountTitle')}
        >
            {realm.password && (
                <form
                    id="kc-form-login"
                    action={url.loginAction}
                    method="post"
                    noValidate
                    className="space-y-4"
                    onSubmit={() => setIsSubmitting(true)}
                >
                    {!usernameHidden && (
                        <Field label={usernameLabel} error={errorText || undefined}>
                            <Input name="username" type="text" autoComplete="username" autoFocus defaultValue={login.username ?? ''} {...invalid} />
                        </Field>
                    )}
                    <Field label={msgStr('password')} error={usernameHidden ? errorText || undefined : undefined}>
                        <Input name="password" type="password" autoComplete="current-password" autoFocus={usernameHidden} {...invalid} />
                    </Field>
                    {realm.rememberMe && !usernameHidden && (
                        <label className="flex min-h-11 items-center gap-2">
                            <input type="checkbox" name="rememberMe" defaultChecked={Boolean(login.rememberMe)} className="size-4 accent-primary" />
                            {msg('rememberMe')}
                        </label>
                    )}
                    <input type="hidden" name="credentialId" defaultValue={auth.selectedCredential ?? ''} />
                    <SubmitButton name="login" disabled={isSubmitting}>
                        {msg('doLogIn')}
                    </SubmitButton>
                    {realm.resetPasswordAllowed && (
                        <div className="text-center">
                            <a className={linkClassName} href={url.loginResetCredentialsUrl}>
                                {msg('doForgotPassword')}
                            </a>
                        </div>
                    )}
                </form>
            )}
        </Template>
    )
}
