'use client'

import Link from 'next/link'
import type { MyAvailabilityEventModel, MyAvailabilityRequestModel } from '@repo/api-client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardTitle } from '@repo/ui/components/ui/card'
import { AnswerButtons } from '@repo/ui/components/AnswerButtons'
import { ErrorState } from '@repo/ui/components/ErrorState'
import { Field } from '@repo/ui/components/Field'
import { StatusBanner } from '@repo/ui/components/StatusBanner'
import { Textarea } from '@repo/ui/components/ui/textarea'
import { countOpenEvents, eventNameWithStart, formatDateWithWeekday, formatTime, generalEmployeeErrorMessage, openEventsText } from '@repo/availability'
import { saveAvailabilityAction, saveGeneralCommentAction, type AvailabilityAnswer, type SaveResult } from '../../actions'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

const commentSaveDelayMs = 600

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

function SaveNotice({ status, focusBeforeRetry }: { status: SaveStatus | undefined; focusBeforeRetry: () => void }) {
    if (status?.state !== 'failed') {
        return null
    }
    const retry = () => {
        focusBeforeRetry()
        status.retry()
    }
    return <ErrorState onRetry={retry}>Nicht gespeichert: {status.message}</ErrorState>
}

export function MyAvailabilityRequestView({ token, request, children }: { token: string; request: MyAvailabilityRequestModel; children?: ReactNode }) {
    const [entries, setEntries] = useState(() => Object.fromEntries(request.events.map((event) => [event.eventId, toEntry(event)])))
    const [openCommentIds, setOpenCommentIds] = useState(() => new Set(request.events.filter((event) => event.comment).map((event) => event.eventId)))
    const [generalComment, setGeneralComment] = useState(request.generalComment ?? '')
    const [statuses, setStatuses] = useState<Record<string, SaveStatus | undefined>>({})
    const saveQueues = useRef(new Map<string, Promise<unknown>>())
    const saveVersions = useRef(new Map<string, number>())
    const pendingCommentSaves = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; saveNow: () => void }>())
    const statusBanner = useRef<HTMLDivElement>(null)
    const eventCards = useRef(new Map<string, HTMLDivElement>())
    const generalCommentField = useRef<HTMLTextAreaElement>(null)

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
                .catch(() => setStatusIfLatest({ state: 'failed', message: generalEmployeeErrorMessage, retry: attempt }))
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
        statusBanner.current?.focus()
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
            <PageHeader
                variant="compact"
                title={request.title}
                homeLink={<Link href={`/l/${token}`} />}
                backLink={<Link href={`/l/${token}`}>Zurück</Link>}
                subtitle={
                    <p>
                        Wann kannst du im Bereich {request.ministryName} dabei sein? Frage von {plannerAsDativeObject}, bitte bis {formatDateWithWeekday(request.deadline)}.
                    </p>
                }
            />
            <PageContent className="space-y-4">
                <StatusBanner ref={statusBanner} tabIndex={-1} variant={openCount === 0 ? 'erledigt' : 'offen'} className="sticky top-0 z-10">
                    <p className="font-semibold">{openEventsText(openCount)}</p>
                    <p className="text-sm">Jede Antwort wird sofort gespeichert. Ändern geht auch nach der Frist, bis {plannerAsSubject} die Planung abschließt.</p>
                </StatusBanner>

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
                        const nameWithStart = eventNameWithStart(eventTitle(event), event.startTime)
                        const isCommentOpen = openCommentIds.has(event.eventId)
                        const isUnanswered = entry.answer === null
                        return (
                            <li key={event.eventId}>
                                <Card
                                    ref={(card) => {
                                        if (card) eventCards.current.set(event.eventId, card)
                                    }}
                                    role="group"
                                    aria-label={nameWithStart}
                                    tabIndex={-1}
                                    highlighted={isUnanswered}
                                >
                                    <CardContent className="space-y-3">
                                        <div>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                                                <p className="text-muted-foreground">
                                                    {formatDateWithWeekday(event.startTime)}, {formatTime(event.startTime)}
                                                </p>
                                                {isUnanswered && <p className="ml-auto font-semibold text-akzent">noch offen</p>}
                                            </div>
                                            <CardTitle className="hyphens-auto">{eventTitle(event)}</CardTitle>
                                            {event.description && <p className="text-sm text-muted-foreground">{event.description}</p>}
                                        </div>
                                        <AnswerButtons
                                            aria-label={`Verfügbarkeit für ${nameWithStart}`}
                                            value={entry.answer}
                                            onChange={(selected) => selectAnswer(event.eventId, selected)}
                                        />
                                        {isCommentOpen ? (
                                            <Textarea
                                                aria-label={`Anmerkung zu ${nameWithStart}`}
                                                autoFocus={!event.comment}
                                                value={entry.comment}
                                                onChange={(changeEvent) => changeComment(event.eventId, changeEvent.target.value)}
                                            />
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="link"
                                                className="px-0"
                                                aria-label={`＋ Anmerkung zu ${nameWithStart}`}
                                                onClick={() => setOpenCommentIds((current) => new Set(current).add(event.eventId))}
                                            >
                                                ＋ Anmerkung
                                            </Button>
                                        )}
                                        {isCommentOpen && isUnanswered && entry.comment !== '' && <p className="text-sm text-muted-foreground">Wird gespeichert, sobald du eine Antwort wählst.</p>}
                                        <SaveNotice status={statuses[event.eventId]} focusBeforeRetry={() => eventCards.current.get(event.eventId)?.focus({ preventScroll: true })} />
                                    </CardContent>
                                </Card>
                            </li>
                        )
                    })}
                </ul>

                <div className="space-y-2">
                    <Field label={`Noch etwas für ${plannerAsObject}? (freiwillig)`}>
                        <Textarea ref={generalCommentField} value={generalComment} onChange={(changeEvent) => changeGeneralComment(changeEvent.target.value)} />
                    </Field>
                    <SaveNotice status={statuses.general} focusBeforeRetry={() => generalCommentField.current?.focus({ preventScroll: true })} />
                </div>
                {children}
            </PageContent>
        </>
    )
}
