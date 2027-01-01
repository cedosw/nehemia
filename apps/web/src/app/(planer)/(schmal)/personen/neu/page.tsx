import { ApiFailureView } from '@/components/ApiFailureView'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { PersonForm } from '../PersonForm'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function CreatePersonPage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFailureView failure={outcome.failure} backLink={overviewPages.persons} />
    }
    return (
        <>
            <PageHeader title="Person anlegen" backLink={backLinkTo(overviewPages.persons)} />
            <PageContent>
                <div className="max-w-2xl">
                    <PersonForm ministries={outcome.data} />
                </div>
            </PageContent>
        </>
    )
}
