import { linkClassName } from '../classes'
import { type PageProps, SubmitButton } from './shared'

export default function LogoutConfirm({ kcContext, i18n, Template }: PageProps<'logout-confirm.ftl'>) {
    const { url, client, logoutConfirm } = kcContext
    const { msg } = i18n

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={false} headerNode={msg('logoutConfirmHeader')}>
            <form action={url.logoutConfirmAction} method="post">
                <input type="hidden" name="session_code" value={logoutConfirm.code} />
                <SubmitButton name="confirmLogout">{msg('doLogout')}</SubmitButton>
            </form>
            {!logoutConfirm.skipLink && client.baseUrl && (
                <div className="text-center">
                    <a className={linkClassName} href={client.baseUrl}>
                        {msg('backToApplication')}
                    </a>
                </div>
            )}
        </Template>
    )
}
