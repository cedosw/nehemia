import { ApiFehler } from '@/components/ApiFehler'
import { Bereichsverwaltung } from './Bereichsverwaltung'
import { loadMinistriesWithRoles } from './loadMinistriesWithRoles'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default async function BereichePage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return (
        <>
            <Seitenkopf title="Bereiche und Rollen" />
            <Seiteninhalt>
                <Bereichsverwaltung initialMinistries={outcome.data} />
            </Seiteninhalt>
        </>
    )
}
