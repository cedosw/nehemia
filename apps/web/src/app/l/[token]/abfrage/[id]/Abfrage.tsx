'use client'

import Link from 'next/link'
import type { MyAvailabilityEventModel, MyAvailabilityRequestModel } from '@repo/api-client'
import { Check } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { Card } from '@repo/ui/components/ui/card'
import { Textarea } from '@repo/ui/components/ui/textarea'
import { cn } from '@repo/ui/lib/utils'
import { countOpenEvents, formatDateWithWeekday, formatTime, openEventsText } from '@repo/availability'
import { saveAvailabilityAction, saveGeneralCommentAction, type AvailabilityAnswer, type SaveResult } from '../../actions'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

const commentSaveDelayMs = 600

const answerOptions: { answer: AvailabilityAnswer; label: string; className: string; selectedClassName: string }[] = [
    { answer: 'YES', label: 'Ja', className: 'text-verfuegbar-ja-foreground', selectedClassName: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja text-verfuegbar-ja-foreground' },
    {
        answer: 'IF_NEEDED',
        label: 'Wenn nötig',
        className: 'text-verfuegbar-wenn-noetig-foreground',
        selectedClassName: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground',
    },
    { answer: 'NO', label: 'Nein', className: 'text-verfuegbar-nein-foreground', selectedClassName: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein text-verfuegbar-nein-foreground' },
]

type EventEntry = { answer: AvailabilityAnswer | null; comment: string }

type SaveStatus = { state: 'saving' } | { state: 'failed'; message: string; retry: () => void }

function toEntry(event: MyAvailabilityEventModel): EventEntry {
    return { answer: event.answer ?? null, comment: event.comment ?? '' }
}

function commentOrNull(comment: string) {
    const trimmed = comment.trim()
    return trimmed === '' ? null : trimmed
}

function eventTitle(event: MyAvailabilityEventModel) {
    return event.name ?? event.type
}

function SaveNotice({ status }: { status: SaveStatus | undefined }) {
    if (status?.state !== 'failed') {
        return null
    }
    return (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
            <span>Nicht gespeichert: {status.message}</span>
            <Button type="button" variant="outline" onClick={status.retry}>
                Erneut versuchen
            </Button>
        </div>
    )
}

function AnswerButtons({ event, answer, onAnswer }: { event: MyAvailabilityEventModel; answer: AvailabilityAnswer | null; onAnswer: (answer: AvailabilityAnswer) => void }) {
    return (
        <div role="group" aria-label={`Verfügbarkeit für ${eventTitle(event)}`} className="flex gap-2">
            {answerOptions.map((option) => {
                const isSelected = answer === option.answer
                return (
                    <Button
                        key={option.answer}
                        type="button"
                        variant="outline"
                        aria-pressed={isSelected}
                        className={cn('flex-1 rounded-lg px-1 text-base', option.className, isSelected && option.selectedClassName)}
                        onClick={() => onAnswer(option.answer)}
                    >
                        {isSelected && <Check aria-hidden />}
                        {option.label}
                    </Button>
                )
            })}
        </div>
    )
}

export function Abfrage({ token, request, children }: { token: string; request: MyAvailabilityRequestModel; children?: ReactNode }) {
    const [entries, setEntries] = useState(() => Object.fromEntries(request.events.map((event) => [event.eventId, toEntry(event)])))
    const [openCommentIds, setOpenCommentIds] = useState(() => new Set(request.events.filter((event) => event.comment).map((event) => event.eventId)))
    const [generalComment, setGeneralComment] = useState(request.generalComment ?? '')
    const [statuses, setStatuses] = useState<Record<string, SaveStatus | undefined>>({})
    const saveQueues = useRef(new Map<string, Promise<unknown>>())
    const saveVersions = useRef(new Map<string, number>())
    const pendingCommentSaves = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; saveNow: () => void }>())

    useEffect(() => {
        const pending = pendingCommentSaves.current
        const saveAllPendingNow = () => [...pending.values()].forEach((entry) => entry.saveNow())
        window.addEventListener('pagehide', saveAllPendingNow)
        return () => {
            window.removeEventListener('pagehide', saveAllPendingNow)
            saveAllPendingNow()
        }
    }, [])

    const plannerAsSubject = request.plannerName ?? 'dein Planer'
    const plannerAsObject = request.plannerName ?? 'deinen Planer'
    const plannerAsDativeObject = request.plannerName ?? 'deinem Planer'

    const openCount = countOpenEvents(request.events.map((event) => entries[event.eventId].answer))
    const nothingAnswered = request.events.length > 0 && openCount === request.events.length

    function setStatus(key: string, status: SaveStatus | undefined) {
        setStatuses((current) => ({ ...current, [key]: status }))
    }

    function save<T>(key: string, send: () => Promise<SaveResult<T>>) {
        const attempt = () => {
            const version = (saveVersions.current.get(key) ?? 0) + 1
            saveVersions.current.set(key, version)
            const setStatusIfLatest = (status: SaveStatus | undefined) => {
                if (saveVersions.current.get(key) === version) {
                    setStatus(key, status)
                }
            }
            setStatus(key, { state: 'saving' })
            const previous = saveQueues.current.get(key) ?? Promise.resolve()
            const finished = previous
                .then(send)
                .then((result) => setStatusIfLatest(result.ok ? undefined : { state: 'failed', message: result.message, retry: attempt }))
                .catch(() => setStatusIfLatest({ state: 'failed', message: 'Das hat nicht geklappt. Bitte später erneut versuchen.', retry: attempt }))
            saveQueues.current.set(key, finished)
        }
        attempt()
    }

    function cancelPendingCommentSave(key: string) {
        clearTimeout(pendingCommentSaves.current.get(key)?.timer)
        pendingCommentSaves.current.delete(key)
    }

    function saveCommentLater(key: string, saveNow: () => void) {
        cancelPendingCommentSave(key)
        const saveOnce = () => {
            cancelPendingCommentSave(key)
            saveNow()
        }
        pendingCommentSaves.current.set(key, { timer: setTimeout(saveOnce, commentSaveDelayMs), saveNow: saveOnce })
    }

    function saveAvailability(eventId: string, answer: AvailabilityAnswer, comment: string) {
        save(eventId, () => saveAvailabilityAction(token, eventId, answer, commentOrNull(comment)))
    }

    function selectAnswer(eventId: string, selected: AvailabilityAnswer) {
        cancelPendingCommentSave(eventId)
        setEntries((current) => ({ ...current, [eventId]: { ...current[eventId], answer: selected } }))
        saveAvailability(eventId, selected, entries[eventId].comment)
    }

    function answerAll(answerForAll: AvailabilityAnswer) {
        request.events.forEach((event) => selectAnswer(event.eventId, answerForAll))
    }

    function changeComment(eventId: string, comment: string) {
        setEntries((current) => ({ ...current, [eventId]: { ...current[eventId], comment } }))
        const currentAnswer = entries[eventId].answer
        if (currentAnswer === null) {
            return
        }
        saveCommentLater(eventId, () => saveAvailability(eventId, currentAnswer, comment))
    }

    function changeGeneralComment(comment: string) {
        setGeneralComment(comment)
        saveCommentLater('general', () => save('general', () => saveGeneralCommentAction(token, request.id, commentOrNull(comment))))
    }

    return (
        <>
            <PageHeader variant="compact"
                title={request.title}
                homeLink={<Link href={`/l/${token}`} />}
                subtitle={
                    <p>
                        Wann kannst du im Bereich {request.ministryName} dabei sein? Frage von {plannerAsDativeObject}, bitte bis {formatDateWithWeekday(request.deadline)}.
                    </p>
                }
            />
            <PageContent className="space-y-4">
                <div
                    className={cn('sticky top-0 z-10 -mx-4 space-y-1 px-4 py-3', openCount === 0 ? 'bg-verfuegbar-ja text-verfuegbar-ja-foreground' : 'bg-primary text-primary-foreground')}
                    role="status"
                >
                    <p className="font-medium">{openEventsText(openCount)}</p>
                    <p className="text-sm">Jede Antwort wird sofort gespeichert. Ändern geht auch nach der Frist, bis {plannerAsSubject} die Planung abschließt.</p>
                </div>

                {nothingAnswered && (
                    <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Kannst du fast immer oder fast nie? Dann nur die Ausnahmen ändern.</p>
                        <div className="flex gap-2">
                            <Button type="button" variant="secondary" className="flex-1" onClick={() => answerAll('YES')}>
                                Alle auf Ja
                            </Button>
                            <Button type="button" variant="secondary" className="flex-1" onClick={() => answerAll('NO')}>
                                Alle auf Nein
                            </Button>
                        </div>
                    </div>
                )}

                <ul className="space-y-3">
                    {request.events.map((event) => {
                        const entry = entries[event.eventId]
                        const isCommentOpen = openCommentIds.has(event.eventId)
                        return (
                            <li key={event.eventId}>
                                <Card className={cn('gap-3 p-4', entry.answer === null && 'border-2 border-primary')}>
                                    <div>
                                        <p className="text-sm text-muted-foreground">
                                            {formatDateWithWeekday(event.startTime)}, {formatTime(event.startTime)}
                                        </p>
                                        <h2 className="text-xl hyphens-auto">{eventTitle(event)}</h2>
                                        {event.description && <p className="text-sm text-muted-foreground">{event.description}</p>}
                                    </div>
                                    <AnswerButtons event={event} answer={entry.answer} onAnswer={(selected) => selectAnswer(event.eventId, selected)} />
                                    {isCommentOpen ? (
                                        <Textarea
                                            aria-label={`Anmerkung zu ${eventTitle(event)}`}
                                            value={entry.comment}
                                            onChange={(changeEvent) => changeComment(event.eventId, changeEvent.target.value)}
                                        />
                                    ) : (
                                        <Button type="button" variant="ghost" className="-mx-3 justify-start px-3" onClick={() => setOpenCommentIds((current) => new Set(current).add(event.eventId))}>
                                            ＋ Anmerkung
                                        </Button>
                                    )}
                                    {isCommentOpen && entry.answer === null && entry.comment !== '' && <p className="text-sm text-muted-foreground">Wird gespeichert, sobald du eine Antwort wählst.</p>}
                                    <SaveNotice status={statuses[event.eventId]} />
                                </Card>
                            </li>
                        )
                    })}
                </ul>

                <div className="space-y-2">
                    <label htmlFor="allgemeiner-kommentar" className="font-medium">
                        Noch etwas für {plannerAsObject}? (freiwillig)
                    </label>
                    <Textarea id="allgemeiner-kommentar" value={generalComment} onChange={(changeEvent) => changeGeneralComment(changeEvent.target.value)} />
                    <SaveNotice status={statuses.general} />
                </div>
                {children}
            </PageContent>
        </>
    )
}
