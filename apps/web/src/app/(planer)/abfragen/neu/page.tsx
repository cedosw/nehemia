import { listEvents, listMinistries, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../Abfrageformular'

export default async function NeueAbfragePage() {
    const options = await apiOptions()
    const [ministries, events, persons] = await Promise.all([callApi(listMinistries(options)), callApi(listEvents(options)), callApi(listPersons(options))])
    if (!ministries.ok) {
        return <ApiFehler failure={ministries.failure} />
    }
    if (!events.ok) {
        return <ApiFehler failure={events.failure} />
    }
    if (!persons.ok) {
        return <ApiFehler failure={persons.failure} />
    }
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Neue Verfügbarkeitsabfrage</h1>
            <Abfrageformular ministries={ministries.data} events={events.data} persons={persons.data} today={todayInBerlin()} />
        </div>
    )
}
