import { getPerson, getPersonalLink, listPersonDevices } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { Geraeteabschnitt } from '../Geraeteabschnitt'
import { Linkabschnitt } from '../Linkabschnitt'
import { fullName } from '../personInput'
import { Pausenabschnitt } from '../Pausenabschnitt'
import { Personenformular } from '../Personenformular'

export default async function PersonBearbeitenPage({ params }: PageProps<'/personen/[id]'>) {
    const { id } = await params
    const options = await apiOptions()
    const [personOutcome, ministriesOutcome, linkOutcome, devicesOutcome] = await Promise.all([
        callApi(getPerson({ ...options, path: { id } })),
        loadMinistriesWithRoles(),
        callApi(getPersonalLink({ ...options, path: { personId: id } })),
        callApi(listPersonDevices({ ...options, path: { personId: id } })),
    ])
    if (!personOutcome.ok) {
        return <ApiFehler failure={personOutcome.failure} />
    }
    if (!ministriesOutcome.ok) {
        return <ApiFehler failure={ministriesOutcome.failure} />
    }
    if (!linkOutcome.ok && linkOutcome.failure.status !== 404) {
        return <ApiFehler failure={linkOutcome.failure} />
    }
    if (!devicesOutcome.ok) {
        return <ApiFehler failure={devicesOutcome.failure} />
    }
    const person = personOutcome.data
    return (
        <div className="space-y-8">
            <h1 className="font-heading text-2xl">{fullName(person)}</h1>
            <Personenformular person={person} ministries={ministriesOutcome.data} />
            <Pausenabschnitt person={person} />
            <Linkabschnitt personId={person.id} hasEmailAddress={person.emailAddresses.length > 0} initialLink={linkOutcome.ok ? linkOutcome.data : undefined} />
            <Geraeteabschnitt personId={person.id} initialDevices={devicesOutcome.data} />
        </div>
    )
}
