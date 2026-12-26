'use client'

import { Check } from 'lucide-react'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

export type Answer = 'YES' | 'IF_NEEDED' | 'NO'

const answerOptions: { answer: Answer; label: string; selectedClassName: string }[] = [
    { answer: 'YES', label: 'Ja', selectedClassName: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja text-verfuegbar-ja-foreground hover:bg-verfuegbar-ja' },
    {
        answer: 'IF_NEEDED',
        label: 'Wenn nötig',
        selectedClassName: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground hover:bg-verfuegbar-wenn-noetig',
    },
    { answer: 'NO', label: 'Nein', selectedClassName: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein text-verfuegbar-nein-foreground hover:bg-verfuegbar-nein' },
]

type Props = {
    value: Answer | null
    onChange: (answer: Answer) => void
    'aria-label': string
    className?: string
}

export function AnswerButtons({ value, onChange, className, 'aria-label': ariaLabel }: Props) {
    return (
        <div data-slot="answer-buttons" role="group" aria-label={ariaLabel} className={cn('flex gap-2', className)}>
            {answerOptions.map((option) => {
                const isSelected = value === option.answer
                return (
                    <Button
                        key={option.answer}
                        type="button"
                        variant="outline"
                        aria-pressed={isSelected}
                        className={cn('h-auto min-h-11 min-w-0 flex-auto rounded-lg px-1 py-1 whitespace-normal', isSelected && option.selectedClassName)}
                        onClick={() => onChange(option.answer)}
                    >
                        {isSelected && <Check aria-hidden="true" />}
                        {option.label}
                    </Button>
                )
            })}
        </div>
    )
}
