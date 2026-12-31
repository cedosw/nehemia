import { Button } from '@repo/ui/components/ui/button'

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
                <Button
                    key={option.value}
                    type="button"
                    variant={option.value === value ? 'default' : 'ghost'}
                    className="px-3 md:px-4"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                >
                    {option.label}
                </Button>
            ))}
        </div>
    )
}
