import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default function NeueVeranstaltungPage() {
    return (
        <>
            <PageHeader title="Neue Veranstaltung" backLink={backLinkTo(overviewPages.veranstaltungen)} />
            <PageContent>
                <Veranstaltungsformular />
            </PageContent>
        </>
    )
}
