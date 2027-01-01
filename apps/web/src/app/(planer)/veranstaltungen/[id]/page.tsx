import { getEvent } from '@repo/api-client'
import { redirect } from 'next/navigation'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { overviewPages } from '@/components/overviewPages'
import { calendarUrl } from '../calendarView'

export default async function EventPage({ params }: PageProps<'/veranstaltungen/[id]'>) {
    const { id } = await params
    const outcome = await callApi(getEvent({ ...(await apiOptions()), path: { id } }))
    if (!outcome.ok) {
        return <ApiFailureView failure={outcome.failure} backLink={overviewPages.events} />
    }
    redirect(calendarUrl({ date: outcome.data.startTime.slice(0, 10), eventId: id }))
}
