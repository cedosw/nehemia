import { listCurrentUserSecondFactors } from '@repo/api-client'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { buttonVariants } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { cn } from '@repo/ui/lib/utils'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { auth } from '@/auth'
import { signInForActionUrl } from '@/auth/accountActions'
import { Aktionshinweis } from './Aktionshinweis'
import { ZweiterFaktor } from './ZweiterFaktor'

export default async function MeinZugangPage({ searchParams }: PageProps<'/mein-zugang'>) {
    const { aktion, kc_action_status: status } = await searchParams
    const [session, secondFactorsOutcome] = await Promise.all([auth(), callApi(listCurrentUserSecondFactors(await apiOptions()))])
    return (
        <>
            <PageHeader title="Mein Zugang" />
            <PageContent className="space-y-6">
                <Aktionshinweis action={aktion} status={status} />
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
                <Card role="region" aria-labelledby="passwort-titel">
                    <CardHeader>
                        <CardTitle id="passwort-titel">Passwort</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <a href={signInForActionUrl('UPDATE_PASSWORD')} className={cn(buttonVariants({ variant: 'outline' }))}>
                            Passwort ändern
                        </a>
                    </CardContent>
                </Card>
                <ZweiterFaktor outcome={secondFactorsOutcome} />
            </PageContent>
        </>
    )
}
