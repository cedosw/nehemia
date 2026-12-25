import type { MyAvailabilityRequestModel } from '@repo/api-client'
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchAvailabilityRequest, saveAvailability, saveGeneralComment } from '@/api/availabilityApi'
import type { ApiFailure } from '@/api/deviceApi'
import { LoadFailure } from '@/components/LoadFailure'
import { SaveNotice } from '@/components/SaveNotice'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'
import { answerOptions, commentOrNull, eventTitle, type AvailabilityAnswer } from '@/availability/availability'
import { countOpenEvents, formatDateWithWeekday, formatTime, openEventsText } from '@repo/availability'
import { useAutosave } from '@/availability/useAutosave'
import { cn } from '@/lib/utils'

type Loaded = { status: 'loading' } | { status: 'loaded'; request: MyAvailabilityRequestModel } | { status: 'failed'; failure: ApiFailure }

type EventEntry = { answer: AvailabilityAnswer | null; comment: string }

export function AvailabilityRequestScreen() {
    const router = useRouter()
    const { id } = useLocalSearchParams<{ id: string }>()
    const { state } = useBinding()
    const deviceToken = state.status === 'bound' ? state.device.deviceToken : undefined
    const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })

    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (deviceToken === undefined) return
        let isCancelled = false
        void fetchAvailabilityRequest(deviceToken, id).then((outcome) => {
            if (!isCancelled) setLoaded(outcome.ok ? { status: 'loaded', request: outcome.data } : { status: 'failed', failure: outcome.failure })
        })
        return () => {
            isCancelled = true
        }
    }, [deviceToken, id, attempt])

    function retry() {
        setLoaded({ status: 'loading' })
        setAttempt((current) => current + 1)
    }

    if (state.status === 'loading') return null
    if (deviceToken === undefined) return <Redirect href="/" />

    return (
        <SafeAreaView className="flex-1 bg-background">
            {loaded.status === 'loaded' ? (
                <RequestForm deviceToken={deviceToken} request={loaded.request} onBack={() => router.back()} />
            ) : (
                <View className="gap-4 p-4">
                    <Button variant="ghost" className="self-start" onPress={() => router.back()}>
                        <Text>Zurück</Text>
                    </Button>
                    {loaded.status === 'failed' && <LoadFailure failure={loaded.failure} onRetry={retry} />}
                </View>
            )}
        </SafeAreaView>
    )
}

function AnswerButtons({ title, answer, onAnswer }: { title: string; answer: AvailabilityAnswer | null; onAnswer: (answer: AvailabilityAnswer) => void }) {
    return (
        <View role="radiogroup" aria-label={`Verfügbarkeit für ${title}`} className="flex-row gap-2">
            {answerOptions.map((option) => {
                const isSelected = answer === option.answer
                return (
                    <Button
                        key={option.answer}
                        variant="outline"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${option.label}, ${title}`}
                        className={cn('flex-1 rounded-lg px-1', isSelected && option.selectedClassName)}
                        onPress={() => onAnswer(option.answer)}
                    >
                        <Text className={option.textClassName}>
                            {isSelected ? '✓ ' : ''}
                            {option.label}
                        </Text>
                    </Button>
                )
            })}
        </View>
    )
}

function RequestForm({ deviceToken, request, onBack }: { deviceToken: string; request: MyAvailabilityRequestModel; onBack: () => void }) {
    const [entries, setEntries] = useState<Record<string, EventEntry>>(() =>
        Object.fromEntries(request.events.map((event) => [event.eventId, { answer: event.answer ?? null, comment: event.comment ?? '' }]))
    )
    const [openCommentIds, setOpenCommentIds] = useState(() => new Set(request.events.filter((event) => event.comment).map((event) => event.eventId)))
    const [generalComment, setGeneralComment] = useState(request.generalComment ?? '')
    const { statuses, save, saveCommentLater, cancelPendingComment } = useAutosave()

    const planner = request.plannerName ?? 'deinem Planer'
    const openCount = countOpenEvents(request.events.map((event) => entries[event.eventId].answer))
    const nothingAnswered = request.events.length > 0 && openCount === request.events.length

    function saveEvent(eventId: string, answer: AvailabilityAnswer, comment: string) {
        save(eventId, () => saveAvailability(deviceToken, eventId, answer, commentOrNull(comment)))
    }

    function selectAnswer(eventId: string, answer: AvailabilityAnswer) {
        cancelPendingComment(eventId)
        setEntries((current) => ({ ...current, [eventId]: { ...current[eventId], answer } }))
        saveEvent(eventId, answer, entries[eventId].comment)
    }

    function changeComment(eventId: string, comment: string) {
        setEntries((current) => ({ ...current, [eventId]: { ...current[eventId], comment } }))
        const answer = entries[eventId].answer
        if (answer === null) return
        saveCommentLater(eventId, () => saveEvent(eventId, answer, comment))
    }

    function changeGeneralComment(comment: string) {
        setGeneralComment(comment)
        saveCommentLater('general', () => save('general', () => saveGeneralComment(deviceToken, request.id, commentOrNull(comment))))
    }

    return (
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerClassName="gap-4 pb-8" stickyHeaderIndices={[1]} keyboardShouldPersistTaps="handled">
                <View className="gap-2 px-4 pt-4">
                    <Button variant="ghost" className="self-start" onPress={onBack}>
                        <Text>Zurück</Text>
                    </Button>
                    <Text variant="h1">{request.title}</Text>
                    <Text>
                        Wann kannst du im Bereich {request.ministryName} dabei sein? Frage von {planner}, bitte bis {formatDateWithWeekday(request.deadline)}.
                    </Text>
                </View>

                <View role="status" className={cn('gap-1 px-4 py-3', openCount === 0 ? 'bg-verfuegbar-ja' : 'bg-primary')}>
                    <Text className={cn('font-sans-semibold', openCount === 0 ? 'text-verfuegbar-ja-foreground' : 'text-primary-foreground')}>{openEventsText(openCount)}</Text>
                    <Text variant="muted" className={openCount === 0 ? 'text-verfuegbar-ja-foreground' : 'text-primary-foreground'}>
                        Jede Antwort wird sofort gespeichert. Ändern geht auch nach der Frist, bis {request.plannerName ?? 'dein Planer'} die Planung abschließt.
                    </Text>
                </View>

                {nothingAnswered && (
                    <View className="gap-2 px-4">
                        <Text variant="muted">Kannst du fast immer oder fast nie? Dann nur die Ausnahmen ändern.</Text>
                        <View className="flex-row gap-2">
                            <Button variant="secondary" className="flex-1" onPress={() => request.events.forEach((event) => selectAnswer(event.eventId, 'YES'))}>
                                <Text>Alle auf Ja</Text>
                            </Button>
                            <Button variant="secondary" className="flex-1" onPress={() => request.events.forEach((event) => selectAnswer(event.eventId, 'NO'))}>
                                <Text>Alle auf Nein</Text>
                            </Button>
                        </View>
                    </View>
                )}

                <View className="gap-3 px-4">
                    {request.events.map((event) => {
                        const entry = entries[event.eventId]
                        const title = eventTitle(event)
                        const isCommentOpen = openCommentIds.has(event.eventId)
                        return (
                            <Card key={event.eventId} className={cn(entry.answer === null && 'border-2 border-primary')}>
                                <View>
                                    <Text variant="muted">
                                        {formatDateWithWeekday(event.startTime)}, {formatTime(event.startTime)}
                                    </Text>
                                    <Text variant="h2">{title}</Text>
                                    {event.description ? <Text variant="muted">{event.description}</Text> : null}
                                </View>
                                <AnswerButtons title={title} answer={entry.answer} onAnswer={(answer) => selectAnswer(event.eventId, answer)} />
                                {isCommentOpen ? (
                                    <Input
                                        aria-label={`Anmerkung zu ${title}`}
                                        multiline
                                        textAlignVertical="top"
                                        className="h-auto min-h-20 py-2"
                                        value={entry.comment}
                                        onChangeText={(comment) => changeComment(event.eventId, comment)}
                                    />
                                ) : (
                                    <Button variant="ghost" className="justify-start" onPress={() => setOpenCommentIds((current) => new Set(current).add(event.eventId))}>
                                        <Text>＋ Anmerkung</Text>
                                    </Button>
                                )}
                                {isCommentOpen && entry.answer === null && entry.comment !== '' && <Text variant="muted">Wird gespeichert, sobald du eine Antwort wählst.</Text>}
                                <SaveNotice status={statuses[event.eventId]} />
                            </Card>
                        )
                    })}
                </View>

                <View className="gap-2 px-4">
                    <Text className="font-sans-medium">Noch etwas für {request.plannerName ?? 'deinen Planer'}? (freiwillig)</Text>
                    <Input
                        aria-label="Allgemeiner Kommentar"
                        multiline
                        textAlignVertical="top"
                        className="h-auto min-h-20 py-2"
                        value={generalComment}
                        onChangeText={changeGeneralComment}
                    />
                    <SaveNotice status={statuses.general} />
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    )
}
