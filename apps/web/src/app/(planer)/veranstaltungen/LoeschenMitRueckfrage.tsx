'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function LoeschenMitRueckfrage({ subject, onConfirm }: { subject: string; onConfirm: () => void }) {
    const [isAsking, setIsAsking] = useState(false)
    if (!isAsking) {
        return (
            <Button variant="ghost" className="text-destructive" aria-label={`${subject} löschen`} onClick={() => setIsAsking(true)}>
                Löschen
            </Button>
        )
    }
    return (
        <span className="flex items-center gap-2" role="group" aria-label={`${subject} wirklich löschen?`}>
            <span className="text-sm">Wirklich löschen?</span>
            <Button
                variant="outline"
                className="text-destructive"
                onClick={() => {
                    setIsAsking(false)
                    onConfirm()
                }}
            >
                Ja, löschen
            </Button>
            <Button variant="ghost" onClick={() => setIsAsking(false)}>
                Abbrechen
            </Button>
        </span>
    )
}
