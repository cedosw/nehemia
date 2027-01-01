import { getCurrentUser, listEvents, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { berlinLocalDateTime } from '@/lib/berlinLocalDateTime'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { EventCalendar } from './EventCalendar'
import { loadedPeriod, parseDate, parseView } from './calendarView'

export default async function EventsPage({ searchParams }: PageProps<'/veranstaltungen'>) {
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
        return <ApiFailureView failure={events.failure} />
    }
    if (!types.ok) {
        return <ApiFailureView failure={types.failure} />
    }
    if (!currentUser.ok) {
        return <ApiFailureView failure={currentUser.failure} />
    }
    return (
        <EventCalendar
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
