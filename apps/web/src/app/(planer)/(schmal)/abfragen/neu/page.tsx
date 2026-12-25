import { listEvents, listMinistries, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../Abfrageformular'
import { overviewPages } from '@/components/overviewPages'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default async function NeueAbfragePage() {
    const options = await apiOptions()
    const [ministries, events, persons] = await Promise.all([callApi(listMinistries(options)), callApi(listEvents(options)), callApi(listPersons(options))])
    if (!ministries.ok) {
        return <ApiFehler failure={ministries.failure} backLink={overviewPages.abfragen} />
    }
    if (!events.ok) {
        return <ApiFehler failure={events.failure} backLink={overviewPages.abfragen} />
    }
    if (!persons.ok) {
        return <ApiFehler failure={persons.failure} backLink={overviewPages.abfragen} />
    }
    return (
        <>
            <Seitenkopf title="Neue Verfügbarkeitsabfrage" backLink={overviewPages.abfragen} />
            <Seiteninhalt>
                <Abfrageformular ministries={ministries.data} events={events.data} persons={persons.data} today={todayInBerlin()} />
            </Seiteninhalt>
        </>
    )
}
