import { ApiFehler } from '@/components/ApiFehler'
import { Bereichsverwaltung } from './Bereichsverwaltung'
import { loadMinistriesWithRoles } from './loadMinistriesWithRoles'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function BereichePage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    return (
        <>
            <PageHeader title="Bereiche und Rollen" />
            <PageContent>
                <Bereichsverwaltung initialMinistries={outcome.data} />
            </PageContent>
        </>
    )
}
