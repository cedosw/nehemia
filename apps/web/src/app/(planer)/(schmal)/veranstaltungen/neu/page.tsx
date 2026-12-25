import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { overviewPages } from '@/components/overviewPages'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default function NeueVeranstaltungPage() {
    return (
        <>
            <Seitenkopf title="Neue Veranstaltung" backLink={overviewPages.veranstaltungen} />
            <Seiteninhalt>
                <Veranstaltungsformular />
            </Seiteninhalt>
        </>
    )
}
