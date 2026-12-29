import { BoxFrame } from '@repo/ui/components/BoxFrame'
import { GateFrame } from '@repo/ui/components/GateFrame'
import { Logo } from '@repo/ui/components/Logo'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { kcSanitize } from 'keycloakify/lib/kcSanitize'
import { useInitialize } from 'keycloakify/login/Template.useInitialize'
import type { TemplateProps } from 'keycloakify/login/TemplateProps'
import { useEffect } from 'react'
import faviconUrl from '../../../web/src/app/favicon.ico?url'
import type { I18n } from './i18n'
import type { KcContext } from './KcContext'
import { linkClassName } from './classes'

const noticeVariants = { error: 'fehler', warning: 'warnung', info: 'info', success: 'info' } as const

/** Das Tor steht für das Hineingehen. */
const pagesInGate: KcContext['pageId'][] = ['login.ftl', 'login-otp.ftl']

/** Die Seitenskripte von Keycloak (Passkeys, Sitzungsabfrage) brauchen weiterhin die Vorlage, ihr Aussehen nicht. */
export default function Template({
    kcContext,
    i18n,
    documentTitle,
    headerNode,
    displayMessage = true,
    displayInfo = false,
    infoNode,
    socialProvidersNode,
    children,
}: TemplateProps<KcContext, I18n>) {
    const { msg, msgStr, currentLanguage } = i18n
    const { auth, url, message, isAppInitiatedAction, realm } = kcContext
    const { isReadyToRender } = useInitialize({ kcContext, doUseDefaultCss: false })

    useEffect(() => {
        document.title = documentTitle ?? msgStr('loginTitle', realm.displayName || realm.name)
        document.documentElement.lang = currentLanguage.languageTag
    })

    if (!isReadyToRender) return null

    // Ohne Anzeigenamen liefert Keycloak den Namen des Realms als Anzeigenamen.
    const gemeindeName = realm.displayName === realm.name ? undefined : realm.displayName
    const showsAttemptedUser = auth?.showUsername && !auth.showResetCredentials
    const showsMessage = displayMessage && message !== undefined && (message.type !== 'warning' || !isAppInitiatedAction)

    const Frame = pagesInGate.includes(kcContext.pageId) ? GateFrame : BoxFrame

    return (
        <Frame>
            <link rel="icon" href={faviconUrl} />
            <header className="flex flex-col items-center gap-2.5 text-center">
                <Logo className="text-logo-lg" />
                {gemeindeName && <p className="text-muted-foreground">{gemeindeName}</p>}
            </header>
            <div className="mt-5 space-y-4">
                <h1 className="text-center text-3xl leading-tight tracking-[-0.02em] text-balance hyphens-auto lg:text-4xl">{headerNode}</h1>
                {showsAttemptedUser && (
                    <p className="text-sm text-muted-foreground">
                        {msg('attemptedUser')} <strong>{auth.attemptedUsername}</strong>.{' '}
                        <a className={linkClassName} href={url.loginRestartFlowUrl}>
                            {msg('restartLoginTooltip')}
                        </a>
                    </p>
                )}
                {showsMessage && (
                    <Notice variant={noticeVariants[message.type]}>
                        <span dangerouslySetInnerHTML={{ __html: kcSanitize(message.summary) }} />
                    </Notice>
                )}
                {children}
                {auth?.showTryAnotherWayLink && (
                    <form action={url.loginAction} method="post">
                        <Button type="submit" variant="link" name="tryAnotherWay" value="on" className="px-0">
                            {msg('doTryAnotherWay')}
                        </Button>
                    </form>
                )}
                {socialProvidersNode}
                {displayInfo && <div>{infoNode}</div>}
                {kcContext.pageId === 'login.ftl' && (
                    <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{msg('hinweisPersoenlicherLink')}</p>
                )}
            </div>
        </Frame>
    )
}
