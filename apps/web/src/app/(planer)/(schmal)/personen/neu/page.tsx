import { ApiFehler } from '@/components/ApiFehler'
import { loadMinistriesWithRoles } from '../../bereiche/loadMinistriesWithRoles'
import { Personenformular } from '../Personenformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function PersonAnlegenPage() {
    const outcome = await loadMinistriesWithRoles()
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} backLink={overviewPages.personen} />
    }
    return (
        <>
            <PageHeader title="Person anlegen" backLink={backLinkTo(overviewPages.personen)} />
            <PageContent>
                <div className="max-w-2xl">
                    <Personenformular ministries={outcome.data} />
                </div>
            </PageContent>
        </>
    )
}
