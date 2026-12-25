import { getEvent } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { overviewPages } from '@/components/overviewPages'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default async function VeranstaltungBearbeitenPage({ params }: PageProps<'/veranstaltungen/[id]'>) {
    const { id } = await params
    const outcome = await callApi(getEvent({ ...(await apiOptions()), path: { id } }))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    return (
        <>
            <Seitenkopf title="Veranstaltung bearbeiten" backLink={overviewPages.veranstaltungen} />
            <Seiteninhalt>
                <Veranstaltungsformular event={outcome.data} />
            </Seiteninhalt>
        </>
    )
}
