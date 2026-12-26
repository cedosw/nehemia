import { View } from 'react-native'
import { answerOptions, type AvailabilityAnswer } from '@/availability/availability'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'

const answerClassNames: Record<AvailabilityAnswer, { width: string; selected: string; text: string; check: string }> = {
    YES: {
        width: 'flex-1',
        selected: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja',
        text: 'text-verfuegbar-ja-foreground',
        check: 'stroke-verfuegbar-ja-foreground',
    },
    IF_NEEDED: {
        width: 'flex-[1.35]',
        selected: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig',
        text: 'text-verfuegbar-wenn-noetig-foreground',
        check: 'stroke-verfuegbar-wenn-noetig-foreground',
    },
    NO: {
        width: 'flex-1',
        selected: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein',
        text: 'text-verfuegbar-nein-foreground',
        check: 'stroke-verfuegbar-nein-foreground',
    },
}

export function AnswerButtons({ title, value, onChange }: { title: string; value: AvailabilityAnswer | null; onChange: (answer: AvailabilityAnswer) => void }) {
    return (
        <View role="radiogroup" aria-label={`Verfügbarkeit für ${title}`} className="flex-row gap-2">
            {answerOptions.map((option) => {
                const isSelected = value === option.answer
                const classNames = answerClassNames[option.answer]
                return (
                    <Button
                        key={option.answer}
                        variant="outline"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${option.label}, ${title}`}
                        className={cn('h-auto min-h-12 gap-1 rounded-lg px-1 py-1', classNames.width, isSelected && cn('border-2', classNames.selected))}
                        onPress={() => onChange(option.answer)}
                    >
                        {isSelected && <Icon name="check" size={16} className={classNames.check} />}
                        <Text className={cn('shrink text-center', isSelected ? cn('font-sans-semibold', classNames.text) : 'font-sans')}>{option.label}</Text>
                    </Button>
                )
            })}
        </View>
    )
}
