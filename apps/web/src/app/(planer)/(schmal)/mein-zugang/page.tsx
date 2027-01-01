import { getCalendarSubscription, listCurrentUserSecondFactors } from '@repo/api-client'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { auth } from '@/auth'
import { actionParam, actionStatusParam } from '@/auth/accountActions'
import { AccountActionLink } from './AccountActionLink'
import { AccountActionNotice } from './AccountActionNotice'
import { CalendarSubscriptionSection } from './CalendarSubscriptionSection'
import { SecondFactorSection } from './SecondFactorSection'

export default async function MyAccessPage({ searchParams }: PageProps<'/mein-zugang'>) {
    const { [actionParam]: action, [actionStatusParam]: status } = await searchParams
    const options = await apiOptions()
    const [session, secondFactorsOutcome, subscriptionOutcome] = await Promise.all([auth(), callApi(listCurrentUserSecondFactors(options)), callApi(getCalendarSubscription(options))])
    return (
        <>
            <PageHeader title="Mein Zugang" />
            <PageContent className="space-y-6">
                <AccountActionNotice action={action} status={status} />
                <Card>
                    <CardContent>
                        <dl className="space-y-2">
                            <div>
                                <dt className="text-sm text-muted-foreground">Name</dt>
                                <dd>{session?.user?.name}</dd>
                            </div>
                            <div>
                                <dt className="text-sm text-muted-foreground">E-Mail-Adresse</dt>
                                <dd className="break-words">{session?.user?.email}</dd>
                            </div>
                        </dl>
                    </CardContent>
                </Card>
                <Card role="region" aria-labelledby="password-title">
                    <CardHeader>
                        <CardTitle id="password-title">Passwort</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <AccountActionLink action="UPDATE_PASSWORD">Passwort ändern</AccountActionLink>
                    </CardContent>
                </Card>
                <SecondFactorSection outcome={secondFactorsOutcome} />
                <CalendarSubscriptionSection outcome={subscriptionOutcome} />
            </PageContent>
        </>
    )
}
