import { KeycloakText, MainLink, type PageProps } from './shared'

export default function Info({ kcContext, i18n, Template }: PageProps<'info.ftl'>) {
    const { messageHeader, message, requiredActions, skipLink, pageRedirectUri, actionUri, client } = kcContext
    const { msg, advancedMsgStr } = i18n
    const actions = requiredActions?.map((action) => advancedMsgStr(`requiredAction.${action}`)).join(', ')
    const link = actionUri && !pageRedirectUri ? { href: actionUri, text: msg('proceedWithAction') } : undefined
    const back = pageRedirectUri ?? client.baseUrl
    const target = link ?? (back ? { href: back, text: msg('backToApplication') } : undefined)

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={false}
            displayMessage={false}
            headerNode={<KeycloakText html={messageHeader ? advancedMsgStr(messageHeader) : message.summary} />}
        >
            {/* Ohne eigene Überschrift ist die Meldung schon die Überschrift. */}
            {(messageHeader || actions) && (
                <p>
                    {messageHeader && <KeycloakText html={message.summary} />} {actions && <strong>{actions}</strong>}
                </p>
            )}
            {!skipLink && target && <MainLink href={target.href}>{target.text}</MainLink>}
        </Template>
    )
}
