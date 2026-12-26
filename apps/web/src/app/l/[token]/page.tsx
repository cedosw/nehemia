import { getMe, listMyAvailabilityRequests } from '@repo/api-client'
import Link from 'next/link'
import { callApiWithoutSignIn } from '@/api/callApi'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { ListCard } from '@repo/ui/components/ListCard'
import { ProgressBar } from '@repo/ui/components/ProgressBar'
import { Darstellungswahl } from '@/components/Darstellungswahl'
import { currentTheme } from '@/theme/currentTheme'
import { countWaitingRequests, formatDateWithWeekday, waitingRequestsText } from '@repo/availability'
import { AppHinweis } from './AppHinweis'
import { LinkFehler } from './LinkFehler'
import { linkOptions } from './linkOptions'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function UebersichtPage({ params }: PageProps<'/l/[token]'>) {
    const { token } = await params
    const options = linkOptions(token)
    const [me, requests] = await Promise.all([callApiWithoutSignIn(getMe(options)), callApiWithoutSignIn(listMyAvailabilityRequests(options))])
    if (!me.ok) {
        return <LinkFehler failure={me.failure} />
    }
    if (!requests.ok) {
        return <LinkFehler failure={requests.failure} />
    }
    return (
        <>
            <PageHeader variant="compact" title={`Hallo ${me.data.firstName}`} subtitle={<p>{waitingRequestsText(countWaitingRequests(requests.data))}</p>} />
            <PageContent className="space-y-6">
                {requests.data.length === 0 ? (
                    <EmptyState>Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</EmptyState>
                ) : (
                    <ul className="space-y-3">
                        {requests.data.map((request) => (
                            <li key={request.id}>
                                <ListCard link={<Link href={`/l/${token}/abfrage/${request.id}`} />} title={request.title}>
                                    <p>bitte bis {formatDateWithWeekday(request.deadline)}</p>
                                    <ProgressBar
                                        className="pt-2"
                                        value={request.answeredEventCount}
                                        max={request.eventCount}
                                        label={`${request.answeredEventCount} von ${request.eventCount} beantwortet`}
                                    />
                                </ListCard>
                            </li>
                        ))}
                    </ul>
                )}
                <AppHinweis />
                <Darstellungswahl initialTheme={await currentTheme()} />
            </PageContent>
        </>
    )
}
