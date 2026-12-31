import { getEvent } from '@repo/api-client'
import { redirect } from 'next/navigation'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { overviewPages } from '@/components/overviewPages'
import { calendarUrl } from '../kalenderZeit'

export default async function VeranstaltungPage({ params }: PageProps<'/veranstaltungen/[id]'>) {
    const { id } = await params
    const outcome = await callApi(getEvent({ ...(await apiOptions()), path: { id } }))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} backLink={overviewPages.veranstaltungen} />
    }
    redirect(calendarUrl({ date: outcome.data.startTime.slice(0, 10), eventId: id }))
}
