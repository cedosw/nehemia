import { getAvailabilityPlanning, listPersons, listRoles } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { overviewPages } from '@/components/overviewPages'
import { AssignmentOverview } from './AssignmentOverview'

export default async function AvailabilityPage({ params }: PageProps<'/abfragen/[id]'>) {
    const { id } = await params
    const options = await apiOptions()
    const planning = await callApi(getAvailabilityPlanning({ ...options, path: { id } }))
    if (!planning.ok) {
        return <ApiFailureView failure={planning.failure} backLink={overviewPages.requests} />
    }
    const [roles, persons] = await Promise.all([callApi(listRoles({ ...options, path: { id: planning.data.request.ministryId } })), callApi(listPersons(options))])
    if (!roles.ok) {
        return <ApiFailureView failure={roles.failure} backLink={overviewPages.requests} />
    }
    if (!persons.ok) {
        return <ApiFailureView failure={persons.failure} backLink={overviewPages.requests} />
    }
    const ownRoleIdsByPerson = Object.fromEntries(persons.data.map((person) => [person.id, person.roles.map((role) => role.id)]))
    return <AssignmentOverview initialPlanning={planning.data} roles={roles.data} ownRoleIdsByPerson={ownRoleIdsByPerson} />
}
