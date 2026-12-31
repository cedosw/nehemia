import { calendarSurfaceClass } from '@repo/ui/lib/calendarColors'
import type { CalendarColor } from '@repo/ui/lib/calendarEvent'
import { cn } from '@repo/ui/lib/utils'

export function ColorChoice({
    legend,
    name,
    options,
    value,
    onChange,
}: {
    legend: string
    name: string
    options: { value: CalendarColor; label: string }[]
    value: CalendarColor
    onChange: (value: CalendarColor) => void
}) {
    return (
        <fieldset data-slot="color-choice" className="space-y-1">
            <legend className="mb-1 text-sm font-medium">{legend}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className={cn(
                            'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-transparent px-3 text-sm font-medium has-checked:border-current has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                            calendarSurfaceClass[option.value]
                        )}
                    >
                        <input type="radio" className="size-4 shrink-0 accent-current outline-none" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
                        <span className="min-w-0">{option.label}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    )
}
