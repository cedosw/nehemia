import type { SecondFactorModel } from '@repo/api-client'
import { ErrorState } from '@repo/ui/components/ErrorState'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import type { ApiOutcome } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { deleteCredentialAction } from '@/auth/accountActions'
import { berlinLocalDateTime } from '@/lib/berlinLocalDateTime'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { AktionsLink } from './AktionsLink'

const nameOf = ({ label }: SecondFactorModel) => label ?? 'Authenticator-App'

function ZweiterFaktorInhalt({ secondFactors }: { secondFactors: SecondFactorModel[] }) {
    if (secondFactors.length === 0) {
        return (
            <>
                <p>Mit einem zweiten Faktor genügt dein Passwort allein nicht zum Anmelden. Du gibst zusätzlich einen Einmalcode aus einer App auf deinem Handy ein.</p>
                <AktionsLink action="CONFIGURE_TOTP" variant="default">
                    Zweiten Faktor einrichten
                </AktionsLink>
            </>
        )
    }
    return (
        <>
            <ul className="divide-y divide-border" aria-label="Authenticator-Apps">
                {secondFactors.map((secondFactor) => (
                    <li key={secondFactor.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-44 flex-1 space-y-0.5">
                            <p className="font-medium break-words">{nameOf(secondFactor)}</p>
                            <p className="text-sm text-muted-foreground">Eingerichtet: {formatDateWithWeekday(berlinLocalDateTime(secondFactor.createdAt))}</p>
                        </div>
                        <AktionsLink action={deleteCredentialAction(secondFactor.id)} aria-label={`Entfernen: ${nameOf(secondFactor)}`}>
                            Entfernen
                        </AktionsLink>
                    </li>
                ))}
            </ul>
            <p className="text-sm text-muted-foreground">Neues Handy? Richte erst das neue Gerät ein und entferne danach das alte.</p>
            <AktionsLink action="CONFIGURE_TOTP">Weiteres Gerät einrichten</AktionsLink>
        </>
    )
}

export function ZweiterFaktor({ outcome }: { outcome: ApiOutcome<SecondFactorModel[]> }) {
    return (
        <Card role="region" aria-labelledby="zweiter-faktor-titel">
            <CardHeader>
                <CardTitle id="zweiter-faktor-titel">Zweiter Faktor</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-4 *:data-[slot=notice]:self-stretch [&>ul]:self-stretch">
                {outcome.ok ? <ZweiterFaktorInhalt secondFactors={outcome.data} /> : <ErrorState>{errorMessageFor(outcome.failure.code)}</ErrorState>}
            </CardContent>
        </Card>
    )
}
