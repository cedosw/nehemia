import { useId } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { ChoicePill } from './ChoicePill'

export type Theme = 'system' | 'light' | 'dark'

const options: { theme: Theme; label: string }[] = [
    { theme: 'system', label: 'System' },
    { theme: 'light', label: 'Hell' },
    { theme: 'dark', label: 'Dunkel' },
]

type Props = { value: Theme; onChange: (theme: Theme) => void; optionsClassName?: string }

export function ThemeChoice({ value, onChange, optionsClassName }: Props) {
    const name = useId()
    return (
        <fieldset data-slot="theme-choice">
            <legend className="mb-2 text-sm text-muted-foreground">Darstellung</legend>
            <div className={cn('flex flex-wrap gap-2', optionsClassName)}>
                {options.map(({ theme, label }) => (
                    <ChoicePill key={theme} type="radio" name={name} checked={value === theme} onChange={() => onChange(theme)}>
                        {label}
                    </ChoicePill>
                ))}
            </div>
        </fieldset>
    )
}
