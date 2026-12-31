import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@repo/ui/components/ui/button'
import type { OpenDay } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, filledFocusClass } from '@repo/ui/lib/calendarColors'
import { WEEKDAYS_LONG, addDays, addMonths, dayNumber, longDate, monthName, weekOf } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const SHOWN_WEEKS = 6

export function CalendarMiniMonth({
    month,
    today,
    selected,
    onMonthChange,
    onSelectDay,
}: {
    month: string
    today: string
    selected?: string
    onMonthChange: (month: string) => void
    onSelectDay: OpenDay
}) {
    const firstMonday = weekOf(`${month}-01`)[0]
    const days = Array.from({ length: SHOWN_WEEKS * 7 }, (_, index) => addDays(firstMonday, index))

    return (
        <div data-slot="calendar-mini-month" className="flex w-60 flex-col gap-1">
            <div className="flex items-center justify-between pl-2">
                <span aria-live="polite" className="font-semibold">
                    {monthName(month)}
                </span>
                <div className="flex">
                    <Button variant="ghost" size="icon-sm" aria-label="Voriger Monat" onClick={() => onMonthChange(addMonths(month, -1))}>
                        <ChevronLeft aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Nächster Monat" onClick={() => onMonthChange(addMonths(month, 1))}>
                        <ChevronRight aria-hidden="true" />
                    </Button>
                </div>
            </div>
            <div className="grid grid-cols-7 justify-items-center text-sm">
                {WEEKDAYS_LONG.map((weekday) => (
                    <abbr key={weekday} title={weekday} className="text-muted-foreground no-underline">
                        {weekday[0]}
                    </abbr>
                ))}
                {days.map((day) => (
                    <button
                        key={day}
                        type="button"
                        aria-label={longDate(day)}
                        aria-current={day === today ? 'date' : undefined}
                        aria-pressed={day === selected}
                        onClick={() => onSelectDay(day)}
                        className={cn(
                            'size-8 rounded-full border-2 border-transparent',
                            !day.startsWith(month) && 'text-muted-foreground',
                            day === selected && 'border-primary font-semibold',
                            day === today ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                            day === today && day === selected && 'border-background ring-2 ring-primary',
                            calendarFocusClass,
                            day === today && filledFocusClass,
                        )}
                    >
                        {dayNumber(day)}
                    </button>
                ))}
            </div>
        </div>
    )
}
