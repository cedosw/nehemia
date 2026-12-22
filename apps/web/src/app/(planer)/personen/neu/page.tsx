import { ApiFehler } from '@/components/ApiFehler'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { Personenformular } from '../Personenformular'

export default async function PersonAnlegenPage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Person anlegen</h1>
            <Personenformular ministries={outcome.data} />
        </div>
    )
}
