import { getEvent, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function VeranstaltungBearbeitenPage({ params }: PageProps<'/veranstaltungen/[id]'>) {
    const { id } = await params
    const options = await apiOptions()
    const [outcome, typesOutcome] = await Promise.all([callApi(getEvent({ ...options, path: { id } })), callApi(listEventTypes(options))])
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    if (!typesOutcome.ok) {
        return <ApiFehler failure={typesOutcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    return (
        <>
            <PageHeader title="Veranstaltung bearbeiten" backLink={backLinkTo(overviewPages.veranstaltungen)} />
            <PageContent>
                <Veranstaltungsformular event={outcome.data} eventTypes={typesOutcome.data} />
            </PageContent>
        </>
    )
}
