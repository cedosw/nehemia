import { listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Veranstaltungsliste } from './Veranstaltungsliste'

export default async function VeranstaltungenPage() {
    const outcome = await callApi(listEvents(await apiOptions()))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return <Veranstaltungsliste initialEvents={outcome.data} today={todayInBerlin()} />
}
