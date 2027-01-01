import { getCurrentUser, getPerson, getPersonalLink, getPersonPermissions, listPersonDevices } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { DeviceSection } from '../DeviceSection'
import { LinkSection } from '../LinkSection'
import { fullName, rolesByMinistryText } from '../personInput'
import { PauseSection } from '../PauseSection'
import { PersonForm } from '../PersonForm'
import { AccessSection } from '../AccessSection'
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

export default async function EditPersonPage({ params }: PageProps<'/personen/[id]'>) {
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
        return <ApiFailureView failure={personOutcome.failure} backLink={overviewPages.persons} />
    }
    if (!ministriesOutcome.ok) {
        return <ApiFailureView failure={ministriesOutcome.failure} backLink={overviewPages.persons} />
    }
    if (!linkOutcome.ok && linkOutcome.failure.status !== 404) {
        return <ApiFailureView failure={linkOutcome.failure} backLink={overviewPages.persons} />
    }
    if (!devicesOutcome.ok) {
        return <ApiFailureView failure={devicesOutcome.failure} backLink={overviewPages.persons} />
    }
    if (!permissionsOutcome.ok) {
        return <ApiFailureView failure={permissionsOutcome.failure} backLink={overviewPages.persons} />
    }
    const person = personOutcome.data
    // Die Abschnitte halten ihre Daten im State: Erst ein neuer key zeigt, was sich durch Archivieren oder einen neuen Link geändert hat.
    const linkStateKey = linkOutcome.ok ? 'link' : 'without-link'
    const devicesStateKey = devicesOutcome.data.map((device) => device.id).join()
    return (
        <>
            <PageHeader title={fullName(person)} backLink={backLinkTo(overviewPages.persons)} subtitle={person.roles.length > 0 && <p>{rolesByMinistryText(person)}</p>} />
            <PageContent className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,3fr)] lg:items-start">
                <PersonForm person={person} ministries={ministriesOutcome.data} />
                <div className="space-y-6">
                    <PauseSection person={person} />
                    <LinkSection key={linkStateKey} personId={person.id} hasEmailAddress={person.emailAddresses.length > 0} initialLink={linkOutcome.ok ? linkOutcome.data : undefined} />
                    <DeviceSection key={devicesStateKey} personId={person.id} initialDevices={devicesOutcome.data} />
                    {permissionsOutcome.data && (
                        <AccessSection key={permissionsOutcome.data.user?.id ?? 'without-user'} person={person} ministries={ministriesOutcome.data.map(({ ministry }) => ministry)} initialPermissions={permissionsOutcome.data} />
                    )}
                </div>
            </PageContent>
        </>
    )
}
