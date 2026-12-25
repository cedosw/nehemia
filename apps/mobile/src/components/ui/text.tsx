import * as Slot from '@rn-primitives/slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { Text as RNText, type TextProps } from 'react-native'
import { cn } from '@/lib/utils'

const textVariants = cva('text-base text-foreground font-sans', {
    variants: {
        variant: {
            default: '',
            h1: 'font-heading-extrabold text-3xl',
            h2: 'font-heading text-xl',
            muted: 'text-sm text-muted-foreground',
            destructive: 'text-sm text-destructive',
        },
    },
    defaultVariants: { variant: 'default' },
})

const TextClassContext = React.createContext<string | undefined>(undefined)

function Text({ className, asChild = false, variant, ...props }: TextProps & VariantProps<typeof textVariants> & { asChild?: boolean }) {
    const textClass = React.useContext(TextClassContext)
    const Component = asChild ? Slot.Text : RNText
    return <Component className={cn(textVariants({ variant }), textClass, className)} {...props} />
}

export { Text, TextClassContext }
