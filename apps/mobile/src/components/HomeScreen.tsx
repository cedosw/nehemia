import type { MyAvailabilityRequestSummaryModel } from '@repo/api-client'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import { fetchAvailabilityRequests } from '@/api/availabilityApi'
import type { ApiFailure } from '@/api/deviceApi'
import { isConnectionFailure, messageFor } from '@/api/errorMessages'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { ListCard } from '@/components/ListCard'
import { LoadingState } from '@/components/LoadingState'
import { Page, PageHeader, PageTitle } from '@/components/Page'
import { ProgressBar } from '@/components/ProgressBar'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import type { StoredDevice } from '@/binding/storedDevice'
import { formatDateWithWeekday } from '@repo/availability'

type Requests = { status: 'loading' } | { status: 'loaded'; requests: MyAvailabilityRequestSummaryModel[] } | { status: 'failed'; failure: ApiFailure }

const countWords = ['Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf']

function waitingRequestsText(requests: MyAvailabilityRequestSummaryModel[]) {
    const waiting = requests.filter((request) => request.answeredEventCount < request.eventCount).length
    if (waiting === 0) return undefined
    if (waiting === 1) return 'Eine Abfrage wartet auf deine Antwort.'
    return `${countWords[waiting - 2] ?? waiting} Abfragen warten auf deine Antwort.`
}

export function HomeScreen({ device }: { device: StoredDevice }) {
    const router = useRouter()
    const [requests, setRequests] = useState<Requests>({ status: 'loading' })
    const [isRefreshing, setIsRefreshing] = useState(false)

    const load = useCallback(async () => {
        const outcome = await fetchAvailabilityRequests(device.deviceToken)
        setRequests(outcome.ok ? { status: 'loaded', requests: outcome.data } : { status: 'failed', failure: outcome.failure })
    }, [device.deviceToken])

    useFocusEffect(
        useCallback(() => {
            void load()
        }, [load])
    )

    async function refresh() {
        setIsRefreshing(true)
        await load()
        setIsRefreshing(false)
    }

    function retry() {
        setRequests({ status: 'loading' })
        void load()
    }

    const waitingText = requests.status === 'loaded' ? waitingRequestsText(requests.requests) : undefined

    return (
        <Page
            testID="startansicht"
            refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} />}
            // Die Füllung über dem Seitenkopf würde unter iOS die Anzeige beim Ziehen zum Aktualisieren verdecken
            header={
                <PageHeader fillsOverscroll={false}>
                    <PageTitle className="mt-13">Hallo {device.firstName}</PageTitle>
                    {waitingText !== undefined && <Text>{waitingText}</Text>}
                </PageHeader>
            }
        >
            {requests.status === 'loading' && <LoadingState />}
            {requests.status === 'failed' && <ErrorState onRetry={isConnectionFailure(requests.failure) ? retry : undefined}>{messageFor(requests.failure)}</ErrorState>}
            {requests.status === 'loaded' && requests.requests.length === 0 && <EmptyState>Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</EmptyState>}
            {requests.status === 'loaded' &&
                requests.requests.map((request) => (
                    <ListCard key={request.id} title={request.title} onPress={() => router.push({ pathname: '/abfrage/[id]', params: { id: request.id } })}>
                        <Text variant="muted">bitte bis {formatDateWithWeekday(request.deadline)}</Text>
                        <View className="pt-1.5">
                            <ProgressBar value={request.answeredEventCount} max={request.eventCount} label={`${request.answeredEventCount} von ${request.eventCount} beantwortet`} />
                        </View>
                    </ListCard>
                ))}
            <Button variant="outline" className="mt-2" onPress={() => router.push('/einstellungen')}>
                <Text>Einstellungen</Text>
            </Button>
        </Page>
    )
}
