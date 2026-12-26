import { Notice } from '@repo/ui/components/Notice'
import { KeycloakText, MainLink, type PageProps } from './shared'

export default function Error({ kcContext, i18n, Template }: PageProps<'error.ftl'>) {
    const { message, client, skipLink } = kcContext
    const { msg } = i18n

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={false} displayMessage={false} headerNode={msg('errorTitle')}>
            <Notice variant="fehler" className="text-base">
                <KeycloakText html={message.summary} />
            </Notice>
            {!skipLink && client?.baseUrl && <MainLink href={client.baseUrl}>{msg('backToApplication')}</MainLink>}
        </Template>
    )
}
