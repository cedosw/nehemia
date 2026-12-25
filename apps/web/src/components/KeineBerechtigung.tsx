import { Seiteninhalt } from './Seiteninhalt'
import { Seitenkopf } from './Seitenkopf'

export function KeineBerechtigung() {
    return (
        <>
            <Seitenkopf title="Keine Berechtigung" />
            <Seiteninhalt>
                <p className="text-muted-foreground">Für diese Seite fehlt die Berechtigung. Bitte an einen Administrator wenden.</p>
            </Seiteninhalt>
        </>
    )
}
