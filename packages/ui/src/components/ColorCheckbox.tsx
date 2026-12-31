'use client'

import { Checkbox } from '@repo/ui/components/ui/checkbox'
import { calendarCheckboxClass } from '@repo/ui/lib/calendarColors'
import type { CalendarColor } from '@repo/ui/lib/calendarEvent'
import { cn } from '@repo/ui/lib/utils'

export function ColorCheckbox({
    label,
    color,
    checked,
    onCheckedChange,
}: {
    label: string
    color: CalendarColor
    checked: boolean
    onCheckedChange: (checked: boolean) => void
}) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <Checkbox
                checked={checked}
                onCheckedChange={(isChecked) => onCheckedChange(isChecked)}
                className={cn('size-5 data-checked:text-card', calendarCheckboxClass[color])}
            />
            <span className="min-w-0 hyphens-auto">{label}</span>
        </label>
    )
}
