import { cva, type VariantProps } from 'class-variance-authority'
import { Pressable, type PressableProps } from 'react-native'
import { TextClassContext } from '@/components/ui/text'
import { cn } from '@/lib/utils'

const buttonVariants = cva('shrink-0 flex-row items-center justify-center gap-2 rounded-full', {
    variants: {
        variant: {
            default: 'bg-primary active:bg-primary/90',
            destructive: 'bg-destructive active:bg-destructive/90',
            outline: 'border border-input bg-card active:bg-accent',
            secondary: 'bg-secondary active:bg-secondary/80',
            ghost: 'active:bg-accent',
        },
        size: {
            default: 'h-11 px-4',
            lg: 'h-12 px-6',
        },
    },
    defaultVariants: { variant: 'default', size: 'default' },
})

const buttonTextVariants = cva('font-sans-medium text-base', {
    variants: {
        variant: {
            default: 'text-primary-foreground',
            destructive: 'text-primary-foreground',
            outline: 'text-foreground',
            secondary: 'text-secondary-foreground',
            ghost: 'text-foreground',
        },
    },
    defaultVariants: { variant: 'default' },
})

type ButtonProps = PressableProps & VariantProps<typeof buttonVariants>

function Button({ className, variant, size, ...props }: ButtonProps) {
    return (
        <TextClassContext.Provider value={buttonTextVariants({ variant })}>
            <Pressable className={cn(props.disabled && 'opacity-50', buttonVariants({ variant, size }), className)} role="button" {...props} />
        </TextClassContext.Provider>
    )
}

export { Button }
