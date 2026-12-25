import { ApiFehler } from '@/components/ApiFehler'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { Personenformular } from '../Personenformular'
import { overviewPages } from '@/components/overviewPages'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default async function PersonAnlegenPage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} backLink={overviewPages.personen} />
    }
    return (
        <>
            <Seitenkopf title="Person anlegen" backLink={overviewPages.personen} />
            <Seiteninhalt>
                <Personenformular ministries={outcome.data} />
            </Seiteninhalt>
        </>
    )
}
