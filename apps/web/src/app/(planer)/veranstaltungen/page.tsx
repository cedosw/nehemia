import { getCurrentUser, listEvents, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { berlinLocalDateTime } from '@/lib/berlinLocalDateTime'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Kalender } from './Kalender'
import { loadedPeriod, parseDate, parseView } from './kalenderZeit'

export default async function VeranstaltungenPage({ searchParams }: PageProps<'/veranstaltungen'>) {
    const parameters = await searchParams
    const today = todayInBerlin()
    const view = parseView(parameters.ansicht)
    const date = parseDate(parameters.datum) ?? today
    const options = await apiOptions()
    const [events, types, currentUser] = await Promise.all([
        callApi(listEvents({ ...options, query: loadedPeriod(view, date) })),
        callApi(listEventTypes(options)),
        callApi(getCurrentUser(options)),
    ])
    if (!events.ok) {
        return <ApiFehler failure={events.failure} />
    }
    if (!types.ok) {
        return <ApiFehler failure={types.failure} />
    }
    if (!currentUser.ok) {
        return <ApiFehler failure={currentUser.failure} />
    }
    return (
        <Kalender
            view={view}
            date={date}
            today={today}
            now={berlinLocalDateTime(new Date().toISOString()).slice(0, 16)}
            events={events.data}
            eventTypes={types.data}
            mayManageEventTypes={currentUser.data.mayManageUsers}
        />
    )
}
