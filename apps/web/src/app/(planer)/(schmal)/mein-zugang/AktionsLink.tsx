import { buttonVariants } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'
import type { ComponentProps } from 'react'
import { type KeycloakAction, signInForActionUrl } from '@/auth/accountActions'

type AktionsLinkProps = Omit<ComponentProps<'a'>, 'href' | 'className'> & { action: KeycloakAction; variant?: 'default' | 'outline' }

export function AktionsLink({ action, variant = 'outline', ...props }: AktionsLinkProps) {
    return <a {...props} href={signInForActionUrl(action)} className={cn(buttonVariants({ variant }))} />
}
