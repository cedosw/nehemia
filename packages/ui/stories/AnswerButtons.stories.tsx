import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { type Answer, AnswerButtons } from '@repo/ui/components/AnswerButtons'

const meta = { title: 'Bausteine/AnswerButtons', component: AnswerButtons } satisfies Meta<typeof AnswerButtons>

export default meta

function Beispiel({ initial }: { initial: Answer | null }) {
    const [answer, setAnswer] = useState(initial)
    return (
        <div className="max-w-sm p-4">
            <AnswerButtons aria-label="Verfügbarkeit für Gottesdienst" value={answer} onChange={setAnswer} />
        </div>
    )
}

export const Ungewaehlt: StoryObj = { render: () => <Beispiel initial={null} /> }
export const Ja: StoryObj = { render: () => <Beispiel initial="YES" /> }
export const WennNoetig: StoryObj = { render: () => <Beispiel initial="IF_NEEDED" /> }
export const Nein: StoryObj = { render: () => <Beispiel initial="NO" /> }
