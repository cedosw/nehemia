import { getEvent } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Veranstaltungsformular } from '../Veranstaltungsformular'

export default async function VeranstaltungBearbeitenPage({ params }: PageProps<'/veranstaltungen/[id]'>) {
    const { id } = await params
    const outcome = await callApi(getEvent({ ...(await apiOptions()), path: { id } }))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Veranstaltung bearbeiten</h1>
            <Veranstaltungsformular event={outcome.data} />
        </div>
    )
}
