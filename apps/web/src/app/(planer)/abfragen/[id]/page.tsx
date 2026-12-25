import { getAvailabilityPlanning, listPersons, listRoles } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { overviewPages } from '@/components/overviewPages'
import { Einteilungsuebersicht } from './Einteilungsuebersicht'

export default async function AbfragePage({ params }: PageProps<'/abfragen/[id]'>) {
    const { id } = await params
    const options = await apiOptions()
    const planning = await callApi(getAvailabilityPlanning({ ...options, path: { id } }))
    if (!planning.ok) {
        return <ApiFehler failure={planning.failure} backLink={overviewPages.abfragen} />
    }
    const [roles, persons] = await Promise.all([callApi(listRoles({ ...options, path: { id: planning.data.request.ministryId } })), callApi(listPersons(options))])
    if (!roles.ok) {
        return <ApiFehler failure={roles.failure} backLink={overviewPages.abfragen} />
    }
    if (!persons.ok) {
        return <ApiFehler failure={persons.failure} backLink={overviewPages.abfragen} />
    }
    const ownRoleIdsByPerson = Object.fromEntries(persons.data.map((person) => [person.id, person.roles.map((role) => role.id)]))
    return <Einteilungsuebersicht initialPlanning={planning.data} roles={roles.data} ownRoleIdsByPerson={ownRoleIdsByPerson} />
}
