import { getMe, listMyAvailabilityRequests } from '@repo/api-client'
import Link from 'next/link'
import { callApiWithoutSignIn } from '@/api/callApi'
import { Card } from '@repo/ui/components/ui/card'
import { formatDateWithWeekday } from '@repo/availability'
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
            <PageHeader variant="compact" title={`Hallo ${me.data.firstName}`} />
            <PageContent className="space-y-6">
                {requests.data.length === 0 ? (
                    <p>Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</p>
                ) : (
                    <ul className="space-y-3">
                        {requests.data.map((request) => (
                            <li key={request.id}>
                                <Link href={`/l/${token}/abfrage/${request.id}`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                                    <Card className="gap-1 p-4">
                                        <span className="font-heading text-xl font-semibold hyphens-auto">{request.title}</span>
                                        <span className="text-sm text-muted-foreground">bitte bis {formatDateWithWeekday(request.deadline)}</span>
                                        <span className="text-sm">
                                            {request.answeredEventCount} von {request.eventCount} beantwortet
                                        </span>
                                    </Card>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
                <AppHinweis />
            </PageContent>
        </>
    )
}
