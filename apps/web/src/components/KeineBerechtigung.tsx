import { Seiteninhalt } from './Seiteninhalt'
import { type BackLink, Seitenkopf } from './Seitenkopf'

export function KeineBerechtigung({ backLink }: { backLink?: BackLink }) {
    return (
        <>
            <Seitenkopf title="Keine Berechtigung" backLink={backLink} />
            <Seiteninhalt>
                <p className="text-muted-foreground">Für diese Seite fehlt die Berechtigung. Bitte an einen Administrator wenden.</p>
            </Seiteninhalt>
        </>
    )
}
