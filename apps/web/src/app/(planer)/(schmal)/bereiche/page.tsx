import { ApiFailureView } from '@/components/ApiFailureView'
import { MinistryManagement } from './MinistryManagement'
import { loadMinistriesWithRoles } from './loadMinistriesWithRoles'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function MinistriesPage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFailureView failure={outcome.failure} />
    }
    return (
        <>
            <PageHeader title="Bereiche und Rollen" />
            <PageContent>
                <MinistryManagement initialMinistries={outcome.data} />
            </PageContent>
        </>
    )
}
