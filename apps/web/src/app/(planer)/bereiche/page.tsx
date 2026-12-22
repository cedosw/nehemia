import { ApiFehler } from '@/components/ApiFehler'
import { Bereichsverwaltung } from './Bereichsverwaltung'
import { loadMinistriesWithRoles } from './loadMinistriesWithRoles'

export default async function BereichePage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Bereiche und Rollen</h1>
            <Bereichsverwaltung initialMinistries={outcome.data} />
        </div>
    )
}
