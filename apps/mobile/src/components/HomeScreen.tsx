import type { MyAvailabilityRequestSummaryModel } from '@repo/api-client'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { fetchAvailabilityRequests } from '@/api/availabilityApi'
import type { ApiFailure } from '@/api/deviceApi'
import { LoadFailure } from '@/components/LoadFailure'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import type { StoredDevice } from '@/binding/storedDevice'
import { formatDateWithWeekday } from '@/availability/formatDate'

type Requests = { status: 'loading' } | { status: 'loaded'; requests: MyAvailabilityRequestSummaryModel[] } | { status: 'failed'; failure: ApiFailure }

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

    return (
        <SafeAreaView className="flex-1 bg-background">
            <ScrollView testID="startansicht" contentContainerClassName="gap-4 p-4" refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} />}>
                <Text variant="h1">Hallo {device.firstName}</Text>
                {requests.status === 'failed' && <LoadFailure failure={requests.failure} onRetry={() => void load()} />}
                {requests.status === 'loaded' && requests.requests.length === 0 && (
                    <Text variant="muted">Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</Text>
                )}
                {requests.status === 'loaded' &&
                    requests.requests.map((request) => (
                        <Pressable key={request.id} role="link" aria-label={request.title} onPress={() => router.push({ pathname: '/abfrage/[id]', params: { id: request.id } })}>
                            <Card className="gap-1">
                                <Text variant="h2">{request.title}</Text>
                                <Text variant="muted">bitte bis {formatDateWithWeekday(request.deadline)}</Text>
                                <Text>
                                    {request.answeredEventCount} von {request.eventCount} beantwortet
                                </Text>
                            </Card>
                        </Pressable>
                    ))}
                <View>
                    <Button variant="outline" onPress={() => router.push('/einstellungen')}>
                        <Text>Einstellungen</Text>
                    </Button>
                </View>
            </ScrollView>
        </SafeAreaView>
    )
}
