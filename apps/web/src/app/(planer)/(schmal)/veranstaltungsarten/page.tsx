import { getCurrentUser, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { MissingPermission } from '@/components/MissingPermission'
import { overviewPages } from '@/components/overviewPages'
import { EventTypeManagement } from './EventTypeManagement'
import { calendarPage } from './calendarPage'

export default async function EventTypesPage() {
    const options = await apiOptions()
    const currentUserOutcome = await callApi(getCurrentUser(options))
    if (!currentUserOutcome.ok) {
        return <ApiFailureView failure={currentUserOutcome.failure} backLink={overviewPages.events} />
    }
    if (!currentUserOutcome.data.mayManageUsers) {
        return <MissingPermission backLink={calendarPage} />
    }
    const typesOutcome = await callApi(listEventTypes(options))
    if (!typesOutcome.ok) {
        return <ApiFailureView failure={typesOutcome.failure} backLink={calendarPage} />
    }
    return <EventTypeManagement initialEventTypes={typesOutcome.data} />
}
