import { listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Veranstaltungsliste } from './Veranstaltungsliste'

function todayAsLocalDate() {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export default async function VeranstaltungenPage() {
    const outcome = await callApi(listEvents(await apiOptions()))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return <Veranstaltungsliste initialEvents={outcome.data} today={todayAsLocalDate()} />
}
