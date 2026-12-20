import { TextInput, type TextInputProps } from 'react-native'
import { cn } from '@/lib/utils'

function Input({ className, ...props }: TextInputProps) {
    return (
        <TextInput
            className={cn('h-11 rounded-md border border-input bg-card px-3 font-sans text-base text-foreground', props.editable === false && 'opacity-50', className)}
            {...props}
        />
    )
}

export { Input }
