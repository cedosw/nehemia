import { getCurrentUser, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'
import { overviewPages } from '@/components/overviewPages'
import { Veranstaltungsartenverwaltung } from './Veranstaltungsartenverwaltung'
import { calendarPage } from './calendarPage'

export default async function VeranstaltungsartenPage() {
    const options = await apiOptions()
    const currentUserOutcome = await callApi(getCurrentUser(options))
    if (!currentUserOutcome.ok) {
        return <ApiFehler failure={currentUserOutcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    if (!currentUserOutcome.data.mayManageUsers) {
        return <KeineBerechtigung backLink={calendarPage} />
    }
    const typesOutcome = await callApi(listEventTypes(options))
    if (!typesOutcome.ok) {
        return <ApiFehler failure={typesOutcome.failure} backLink={calendarPage} />
    }
    return <Veranstaltungsartenverwaltung initialEventTypes={typesOutcome.data} />
}
