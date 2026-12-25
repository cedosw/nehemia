import { Veranstaltungsformular } from '../Veranstaltungsformular'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default function NeueVeranstaltungPage() {
    return (
        <>
            <Seitenkopf title="Neue Veranstaltung" backLink={{ href: '/veranstaltungen', label: 'Veranstaltungen' }} />
            <Seiteninhalt>
                <Veranstaltungsformular />
            </Seiteninhalt>
        </>
    )
}
