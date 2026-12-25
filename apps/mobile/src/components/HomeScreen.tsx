import type { MyAvailabilityRequestSummaryModel } from '@repo/api-client'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, RefreshControl, View } from 'react-native'
import { fetchAvailabilityRequests } from '@/api/availabilityApi'
import type { ApiFailure } from '@/api/deviceApi'
import { LoadFailure } from '@/components/LoadFailure'
import { Page, PageHeader, PageTitle } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icons'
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

function RequestCard({ request, onPress }: { request: MyAvailabilityRequestSummaryModel; onPress: () => void }) {
    const answeredPercent = request.eventCount === 0 ? 0 : Math.round((request.answeredEventCount / request.eventCount) * 100)
    return (
        <Pressable role="link" aria-label={request.title} onPress={onPress}>
            <Card className="flex-row items-center p-4">
                <View className="flex-1 gap-1">
                    <Text variant="h2">{request.title}</Text>
                    <Text variant="muted">bitte bis {formatDateWithWeekday(request.deadline)}</Text>
                    <View className="flex-row flex-wrap items-center gap-2.5 pt-1.5">
                        <View aria-hidden className="h-2 w-[84px] overflow-hidden rounded-full bg-saarwasser">
                            <View className="h-full bg-primary" style={{ width: `${answeredPercent}%` }} />
                        </View>
                        <Text className="font-sans-medium text-[15px]">
                            {request.answeredEventCount} von {request.eventCount} beantwortet
                        </Text>
                    </View>
                </View>
                <Icon name="chevronRight" className="stroke-primary" />
            </Card>
        </Pressable>
    )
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

    const waitingText = requests.status === 'loaded' ? waitingRequestsText(requests.requests) : undefined

    return (
        <Page
            testID="startansicht"
            refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} />}
            // Die Füllung über dem Seitenkopf würde unter iOS die Anzeige beim Ziehen zum Aktualisieren verdecken
            header={
                <PageHeader fillsOverscroll={false}>
                    <PageTitle className="mt-10 text-[34px] leading-10">Hallo {device.firstName}</PageTitle>
                    {waitingText !== undefined && <Text>{waitingText}</Text>}
                </PageHeader>
            }
        >
            {requests.status === 'failed' && <LoadFailure failure={requests.failure} onRetry={() => void load()} />}
            {requests.status === 'loaded' && requests.requests.length === 0 && <Text variant="muted">Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</Text>}
            {requests.status === 'loaded' &&
                requests.requests.map((request) => (
                    <RequestCard key={request.id} request={request} onPress={() => router.push({ pathname: '/abfrage/[id]', params: { id: request.id } })} />
                ))}
            <Button variant="outline" className="mt-2" onPress={() => router.push('/einstellungen')}>
                <Text>Einstellungen</Text>
            </Button>
        </Page>
    )
}
