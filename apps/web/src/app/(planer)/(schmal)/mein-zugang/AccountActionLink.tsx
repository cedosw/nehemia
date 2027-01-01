import { buttonVariants } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'
import type { ComponentProps } from 'react'
import { type KeycloakAction, signInForActionUrl } from '@/auth/accountActions'

type AccountActionLinkProps = Omit<ComponentProps<'a'>, 'href' | 'className'> & { action: KeycloakAction }

export function AccountActionLink({ action, ...props }: AccountActionLinkProps) {
    return <a {...props} href={signInForActionUrl(action)} className={cn(buttonVariants({ variant: 'outline' }))} />
}
