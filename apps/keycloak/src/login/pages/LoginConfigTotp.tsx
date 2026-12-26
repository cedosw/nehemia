import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { linkClassName } from '../classes'
import { CancelButton, fieldError, LogoutOtherSessions, type PageProps, SubmitButton } from './shared'

export default function LoginConfigTotp({ kcContext, i18n, Template }: PageProps<'login-config-totp.ftl'>) {
    const { url, isAppInitiatedAction, totp, mode, messagesPerField } = kcContext
    const { msg, msgStr, advancedMsg } = i18n
    // Ohne Fehler bleibt der Fokus oben, sonst spränge die Seite an der Anleitung vorbei.
    const focusesCode = messagesPerField.existsError('totp')
    const focusesDeviceName = !focusesCode && messagesPerField.existsError('userLabel')

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            displayMessage={!messagesPerField.existsError('totp', 'userLabel')}
            headerNode={msg('loginTotpTitle')}
        >
            <ol className="list-decimal space-y-3 pl-5">
                <li>
                    <p>{msg('loginTotpStep1')}</p>
                    <ul className="list-disc pl-5">
                        {totp.supportedApplications.map((application) => (
                            <li key={application}>{advancedMsg(application)}</li>
                        ))}
                    </ul>
                </li>
                {mode === 'manual' ? (
                    <>
                        <li>
                            <p>{msg('loginTotpManualStep2')}</p>
                            <p className="font-mono break-all">{totp.totpSecretEncoded}</p>
                            <a className={linkClassName} href={totp.qrUrl}>
                                {msg('loginTotpScanBarcode')}
                            </a>
                        </li>
                        <li>
                            <p>{msg('loginTotpManualStep3')}</p>
                            <ul className="list-disc pl-5">
                                <li>
                                    {msg('loginTotpType')}: {msg(`loginTotp.${totp.policy.type}`)}
                                </li>
                                <li>
                                    {msg('loginTotpAlgorithm')}: {totp.policy.getAlgorithmKey()}
                                </li>
                                <li>
                                    {msg('loginTotpDigits')}: {totp.policy.digits}
                                </li>
                                <li>
                                    {totp.policy.type === 'totp' ? msg('loginTotpInterval') : msg('loginTotpCounter')}:{' '}
                                    {totp.policy.type === 'totp' ? totp.policy.period : totp.policy.initialCounter}
                                </li>
                            </ul>
                        </li>
                    </>
                ) : (
                    <li>
                        <p>{msg('loginTotpStep2')}</p>
                        <img className="max-w-full rounded-lg" src={`data:image/png;base64, ${totp.totpSecretQrCode}`} alt={msgStr('qrCodeAlt')} />
                        <a className={linkClassName} href={totp.manualUrl}>
                            {msg('loginTotpUnableToScan')}
                        </a>
                    </li>
                )}
                <li>
                    <p>{msg('loginTotpStep3')}</p>
                    <p>{msg('loginTotpStep3DeviceName')}</p>
                </li>
            </ol>
            <form action={url.loginAction} method="post" noValidate className="space-y-4">
                <Field label={msgStr('authenticatorCode')} error={fieldError(messagesPerField.get('totp'))}>
                    <Input name="totp" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus={focusesCode} />
                </Field>
                <Field label={msgStr('loginTotpDeviceName')} error={fieldError(messagesPerField.get('userLabel'))}>
                    <Input
                        name="userLabel"
                        type="text"
                        autoComplete="off"
                        required={totp.otpCredentials.length >= 1}
                        autoFocus={focusesDeviceName}
                    />
                </Field>
                <input type="hidden" name="totpSecret" value={totp.totpSecret} />
                {mode && <input type="hidden" name="mode" value={mode} />}
                <LogoutOtherSessions label={msg('logoutOtherSessions')} />
                <div className="space-y-2">
                    <SubmitButton>{msg('doSubmit')}</SubmitButton>
                    {isAppInitiatedAction && <CancelButton>{msg('doCancel')}</CancelButton>}
                </div>
            </form>
        </Template>
    )
}
