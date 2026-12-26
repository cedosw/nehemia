'use client'

import { Check } from 'lucide-react'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

export type Answer = 'YES' | 'IF_NEEDED' | 'NO'

const answerOptions: { answer: Answer; label: string; selectedClassName: string }[] = [
    { answer: 'YES', label: 'Ja', selectedClassName: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja text-verfuegbar-ja-foreground' },
    {
        answer: 'IF_NEEDED',
        label: 'Wenn nötig',
        selectedClassName: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground',
    },
    { answer: 'NO', label: 'Nein', selectedClassName: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein text-verfuegbar-nein-foreground' },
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
                    // Ohne Haken gleicht das größere Padding dessen Breite aus, damit die Knöpfe beim Wählen nicht springen.
                    <Button
                        key={option.answer}
                        type="button"
                        variant="outline"
                        aria-pressed={isSelected}
                        className={cn('h-auto min-h-11 min-w-0 flex-auto gap-1 rounded-lg py-1 whitespace-normal', isSelected ? cn('px-1', option.selectedClassName) : 'px-3.5')}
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
