import { buttonVariants } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'
import { MainLink, type PageProps } from './shared'

export default function LoginPageExpired({ kcContext, i18n, Template }: PageProps<'login-page-expired.ftl'>) {
    const { url } = kcContext
    const { msg } = i18n

    return (
        <Template kcContext={kcContext} i18n={i18n} doUseDefaultCss={false} headerNode={msg('pageExpiredTitle')}>
            <div className="space-y-2">
                <MainLink href={url.loginRestartFlowUrl}>{msg('doRestartLogin')}</MainLink>
                <a href={url.loginAction} className={cn(buttonVariants({ variant: 'outline' }), 'h-auto min-h-11 w-full text-center whitespace-normal')}>
                    {msg('doContinueLogin')}
                </a>
            </div>
        </Template>
    )
}
