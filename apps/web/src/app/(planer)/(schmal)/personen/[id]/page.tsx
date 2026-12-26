import { getCurrentUser, getPerson, getPersonalLink, getPersonPermissions, listPersonDevices } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { Geraeteabschnitt } from '../Geraeteabschnitt'
import { Linkabschnitt } from '../Linkabschnitt'
import { fullName, rolesByMinistryText } from '../personInput'
import { Pausenabschnitt } from '../Pausenabschnitt'
import { Personenformular } from '../Personenformular'
import { Zugangsabschnitt } from '../Zugangsabschnitt'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

async function loadPermissionsForAdmin(options: Awaited<ReturnType<typeof apiOptions>>, personId: string) {
    const currentUserOutcome = await callApi(getCurrentUser(options))
    if (!currentUserOutcome.ok) {
        return currentUserOutcome
    }
    if (!currentUserOutcome.data.mayManageUsers) {
        return { ok: true, data: undefined } as const
    }
    return callApi(getPersonPermissions({ ...options, path: { personId } }))
}

export default async function PersonBearbeitenPage({ params }: PageProps<'/personen/[id]'>) {
    const { id } = await params
    const options = await apiOptions()
    const [personOutcome, ministriesOutcome, linkOutcome, devicesOutcome, permissionsOutcome] = await Promise.all([
        callApi(getPerson({ ...options, path: { id } })),
        loadMinistriesWithRoles(),
        callApi(getPersonalLink({ ...options, path: { personId: id } })),
        callApi(listPersonDevices({ ...options, path: { personId: id } })),
        loadPermissionsForAdmin(options, id),
    ])
    if (!personOutcome.ok) {
        return <ApiFehler failure={personOutcome.failure} backLink={overviewPages.personen} />
    }
    if (!ministriesOutcome.ok) {
        return <ApiFehler failure={ministriesOutcome.failure} backLink={overviewPages.personen} />
    }
    if (!linkOutcome.ok && linkOutcome.failure.status !== 404) {
        return <ApiFehler failure={linkOutcome.failure} backLink={overviewPages.personen} />
    }
    if (!devicesOutcome.ok) {
        return <ApiFehler failure={devicesOutcome.failure} backLink={overviewPages.personen} />
    }
    if (!permissionsOutcome.ok) {
        return <ApiFehler failure={permissionsOutcome.failure} backLink={overviewPages.personen} />
    }
    const person = personOutcome.data
    // Die Abschnitte halten ihre Daten im State: Erst ein neuer key zeigt, was sich durch Archivieren oder einen neuen Link geändert hat.
    const linkStateKey = linkOutcome.ok ? 'link' : 'ohne-link'
    const devicesStateKey = devicesOutcome.data.map((device) => device.id).join()
    return (
        <>
            <PageHeader title={fullName(person)} backLink={backLinkTo(overviewPages.personen)} subtitle={person.roles.length > 0 && <p>{rolesByMinistryText(person)}</p>} />
            <PageContent className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,3fr)] lg:items-start">
                <Personenformular person={person} ministries={ministriesOutcome.data} />
                <div className="space-y-6">
                    <Pausenabschnitt person={person} />
                    <Linkabschnitt key={linkStateKey} personId={person.id} hasEmailAddress={person.emailAddresses.length > 0} initialLink={linkOutcome.ok ? linkOutcome.data : undefined} />
                    <Geraeteabschnitt key={devicesStateKey} personId={person.id} initialDevices={devicesOutcome.data} />
                    {permissionsOutcome.data && (
                        <Zugangsabschnitt key={permissionsOutcome.data.user?.id ?? 'ohne-nutzer'} person={person} ministries={ministriesOutcome.data.map(({ ministry }) => ministry)} initialPermissions={permissionsOutcome.data} />
                    )}
                </div>
            </PageContent>
        </>
    )
}
