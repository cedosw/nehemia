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
                    // Padding und unsichtbare halbfette Kopie des Texts gleichen Haken, Rand und Schriftstärke aus, damit die Knöpfe beim Wählen nicht springen.
                    <Button
                        key={option.answer}
                        type="button"
                        variant="outline"
                        aria-pressed={isSelected}
                        className={cn(
                            'h-auto min-h-11 min-w-0 flex-auto gap-1 rounded-lg py-1 whitespace-normal',
                            isSelected ? cn('border-2 px-0.75 font-semibold', option.selectedClassName) : 'px-3.5 font-normal',
                        )}
                        onClick={() => onChange(option.answer)}
                    >
                        {isSelected && <Check aria-hidden="true" />}
                        <span data-label={option.label} className="after:invisible after:block after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]">
                            {option.label}
                        </span>
                    </Button>
                )
            })}
        </div>
    )
}
