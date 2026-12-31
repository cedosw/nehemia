import { getCalendarSubscription, listCurrentUserSecondFactors } from '@repo/api-client'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { auth } from '@/auth'
import { actionParam, actionStatusParam } from '@/auth/accountActions'
import { AktionsLink } from './AktionsLink'
import { Aktionshinweis } from './Aktionshinweis'
import { Kalenderabo } from './Kalenderabo'
import { ZweiterFaktor } from './ZweiterFaktor'

export default async function MeinZugangPage({ searchParams }: PageProps<'/mein-zugang'>) {
    const { [actionParam]: action, [actionStatusParam]: status } = await searchParams
    const options = await apiOptions()
    const [session, secondFactorsOutcome, subscriptionOutcome] = await Promise.all([auth(), callApi(listCurrentUserSecondFactors(options)), callApi(getCalendarSubscription(options))])
    return (
        <>
            <PageHeader title="Mein Zugang" />
            <PageContent className="space-y-6">
                <Aktionshinweis action={action} status={status} />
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
                <Card role="region" aria-labelledby="passwort-titel">
                    <CardHeader>
                        <CardTitle id="passwort-titel">Passwort</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <AktionsLink action="UPDATE_PASSWORD">Passwort ändern</AktionsLink>
                    </CardContent>
                </Card>
                <ZweiterFaktor outcome={secondFactorsOutcome} />
                <Kalenderabo outcome={subscriptionOutcome} />
            </PageContent>
        </>
    )
}
