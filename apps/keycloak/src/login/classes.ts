import { buttonVariants } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'
import type { ClassKey } from 'keycloakify/login/TemplateProps'

export const linkClassName =
    'inline-flex min-h-11 cursor-pointer items-center rounded-lg font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50'

export const inputClassName =
    'h-11 w-full min-w-0 rounded-lg border border-input bg-card px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive'

const choiceClassName =
    'flex w-full cursor-pointer items-center gap-3 rounded-lg border border-input bg-card p-3 text-left outline-none hover:bg-saarwasser focus-visible:ring-3 focus-visible:ring-ring/50'

/** Aussehen der Seiten, die Keycloakify mitbringt. Die eigenen Seiten nutzen die Bausteine direkt. */
export const classes: Partial<Record<ClassKey, string>> = {
    kcFormClass: 'space-y-4',
    kcFormGroupClass: 'space-y-2',
    kcLabelClass: 'block text-sm font-medium',
    kcInputClass: inputClassName,
    kcTextareaClass: cn(inputClassName, 'h-auto py-2'),
    kcInputGroup: 'flex gap-1',
    kcInputErrorMessageClass: 'block text-sm text-destructive',
    kcFormPasswordVisibilityButtonClass: buttonVariants({ variant: 'outline', size: 'icon' }),
    kcFormPasswordVisibilityIconShow: 'before:content-["👁"]',
    kcFormPasswordVisibilityIconHide: 'before:content-["✕"]',
    kcFormButtonsClass: 'flex flex-col gap-2 pt-2',
    kcButtonClass: cn(buttonVariants({ variant: 'outline' }), 'h-auto min-h-11 w-full whitespace-normal'),
    // Mit ! gegen die Variante outline, die Keycloakify immer mit angibt.
    kcButtonPrimaryClass: 'border-transparent! bg-primary! text-primary-foreground! hover:bg-primary/90!',
    kcSelectAuthListClass: 'space-y-2',
    kcSelectAuthListItemClass: choiceClassName,
    kcSelectAuthListItemBodyClass: 'min-w-0 flex-1',
    kcSelectAuthListItemHeadingClass: 'font-semibold',
    kcSelectAuthListItemDescriptionClass: 'text-sm text-muted-foreground',
    kcLoginOTPListClass: choiceClassName,
    kcRecoveryCodesWarning: 'rounded-lg bg-warnung p-3 text-sm text-warnung-foreground',
    kcRecoveryCodesList: 'grid list-none grid-cols-1 gap-1 rounded-lg border border-border p-3 font-mono text-sm',
    kcRecoveryCodesActions: 'flex flex-wrap gap-2',
    kcRecoveryCodesConfirmation: 'flex items-center gap-2',
}
