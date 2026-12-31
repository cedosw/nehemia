import { listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function NeueVeranstaltungPage() {
    const typesOutcome = await callApi(listEventTypes(await apiOptions()))
    if (!typesOutcome.ok) {
        return <ApiFehler failure={typesOutcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    return (
        <>
            <PageHeader title="Neue Veranstaltung" backLink={backLinkTo(overviewPages.veranstaltungen)} />
            <PageContent>
                <Veranstaltungsformular eventTypes={typesOutcome.data} />
            </PageContent>
        </>
    )
}
