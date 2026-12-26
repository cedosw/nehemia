import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { linkClassName } from '../classes'
import { fieldError, type PageProps, SubmitButton } from './shared'

export default function LoginResetPassword({ kcContext, i18n, Template }: PageProps<'login-reset-password.ftl'>) {
    const { url, realm, auth, messagesPerField } = kcContext
    const { msg, msgStr } = i18n
    const error = messagesPerField.get('username')
    const usernameLabel = !realm.loginWithEmailAllowed
        ? msgStr('username')
        : realm.registrationEmailAsUsername
          ? msgStr('email')
          : msgStr('usernameOrEmail')

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            displayMessage={!error}
            headerNode={msg('emailForgotTitle')}
        >
            <p>{msg(realm.duplicateEmailsAllowed ? 'emailInstructionUsername' : 'emailInstruction')}</p>
            <form action={url.loginAction} method="post" noValidate className="space-y-4">
                <Field label={usernameLabel} error={fieldError(error)}>
                    <Input name="username" type="text" autoComplete="username" autoFocus defaultValue={auth.attemptedUsername ?? ''} />
                </Field>
                <SubmitButton>{msg('doSubmit')}</SubmitButton>
            </form>
            <div className="text-center">
                <a className={linkClassName} href={url.loginUrl}>
                    {msg('backToLogin')}
                </a>
            </div>
        </Template>
    )
}
