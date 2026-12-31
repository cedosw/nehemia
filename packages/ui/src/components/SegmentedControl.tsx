import { cn } from '@repo/ui/lib/utils'

export function SegmentedControl<Value extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string
    options: { value: Value; label: string }[]
    value: Value | undefined
    onChange: (value: Value) => void
}) {
    return (
        <div role="group" aria-label={label} data-slot="segmented-control" className="inline-flex gap-1 rounded-full bg-card p-1">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        'h-11 rounded-full px-3 md:px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                        option.value === value ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}
