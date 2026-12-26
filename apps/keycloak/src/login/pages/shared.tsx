import { Button, buttonVariants } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'
import { kcSanitize } from 'keycloakify/lib/kcSanitize'
import type { PageProps as KeycloakifyPageProps } from 'keycloakify/login/pages/PageProps'
import type { ComponentProps, ReactNode } from 'react'
import type { I18n } from '../i18n'
import type { KcContext } from '../KcContext'

export type PageProps<PageId extends KcContext['pageId']> = KeycloakifyPageProps<Extract<KcContext, { pageId: PageId }>, I18n>

/** Meldungen von Keycloak enthalten Markup und HTML-Entitäten. */
export function KeycloakText({ html }: { html: string }) {
    return <span dangerouslySetInnerHTML={{ __html: kcSanitize(html) }} />
}

export function fieldError(message: string) {
    return message ? <KeycloakText html={message} /> : undefined
}

export function SubmitButton({ className, ...props }: ComponentProps<typeof Button>) {
    return <Button type="submit" className={cn('w-full', className)} {...props} />
}

export function CancelButton({ children }: { children: ReactNode }) {
    return (
        <Button type="submit" variant="outline" name="cancel-aia" value="true" className="w-full">
            {children}
        </Button>
    )
}

export function MainLink({ href, children }: { href: string; children: ReactNode }) {
    return (
        <a href={href} className={cn(buttonVariants(), 'w-full')}>
            {children}
        </a>
    )
}

export function CheckboxRow({ label, ...props }: ComponentProps<'input'> & { label: ReactNode }) {
    return (
        <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="size-4 shrink-0 accent-primary" {...props} />
            <span>{label}</span>
        </label>
    )
}

export function LogoutOtherSessions({ label }: { label: ReactNode }) {
    return <CheckboxRow name="logout-sessions" value="on" label={label} />
}

export function usernameLabel(
    realm: { loginWithEmailAllowed: boolean; registrationEmailAsUsername: boolean },
    msgStr: I18n['msgStr']
) {
    if (!realm.loginWithEmailAllowed) return msgStr('username')
    return msgStr(realm.registrationEmailAsUsername ? 'email' : 'usernameOrEmail')
}
