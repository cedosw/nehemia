'use client'

import type { PersonModel } from '@repo/api-client'
import Link from 'next/link'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatGermanDate } from './formatGermanDate'
import { fullName } from './personInput'
import { personenkanal, personenkanalAnzeige } from './personenkanal'

export type LinkStatus = 'gueltig' | 'keiner' | 'unbekannt'

const linkStatusLabels: Record<LinkStatus, string> = { gueltig: 'Link gültig', keiner: 'Kein Link', unbekannt: 'Link unbekannt' }

function rolesByMinistry(person: PersonModel) {
    const rolesOfMinistry = new Map<string, string[]>()
    for (const role of person.roles) {
        rolesOfMinistry.set(role.ministry.name, [...(rolesOfMinistry.get(role.ministry.name) ?? []), role.name])
    }
    return [...rolesOfMinistry].map(([ministry, roles]) => `${ministry}: ${roles.join(', ')}`).join(' · ')
}

function pauseLabel(person: PersonModel) {
    if (!person.pause) {
        return undefined
    }
    return person.pause.until ? `pausiert bis ${formatGermanDate(person.pause.until)}` : 'pausiert'
}

function ChannelMark({ person, linkStatus, deviceCount }: { person: PersonModel; linkStatus: LinkStatus; deviceCount: number | undefined }) {
    if (deviceCount === undefined) {
        return null
    }
    const { symbol, label } = personenkanalAnzeige[personenkanal(person, linkStatus, deviceCount)]
    return (
        <span role="img" aria-label={label} title={label}>
            {symbol}
        </span>
    )
}

export function Personenliste({ persons, linkStatuses, deviceCounts }: { persons: PersonModel[]; linkStatuses: Record<string, LinkStatus>; deviceCounts: Record<string, number> }) {
    const [search, setSearch] = useState('')
    const shown = persons
        .filter((person) => fullName(person).toLowerCase().includes(search.trim().toLowerCase()))
        .sort((first, second) => fullName(first).localeCompare(fullName(second), 'de'))

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-heading text-2xl">Personen</h1>
                <Button className="ml-auto" nativeButton={false} render={<Link href="/personen/neu" />}>
                    Person anlegen
                </Button>
            </div>
            <Input aria-label="Nach Name suchen" placeholder="Nach Name suchen" value={search} onChange={(event) => setSearch(event.target.value)} className="max-w-sm" />
            {shown.length === 0 ? (
                <p className="text-muted-foreground">Keine Personen gefunden.</p>
            ) : (
                <ul className="divide-y divide-border rounded-lg border border-border bg-card px-4" aria-label="Personen">
                    {shown.map((person) => (
                        <li key={person.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                            <Link href={`/personen/${person.id}`} className="min-w-44 font-medium text-primary underline-offset-4 hover:underline">
                                {fullName(person)}
                            </Link>
                            <span className="min-w-48 text-sm text-muted-foreground">{person.emailAddresses[0]}</span>
                            <span className="text-sm">{rolesByMinistry(person)}</span>
                            {pauseLabel(person) && <span className="text-sm font-medium text-muted-foreground">{pauseLabel(person)}</span>}
                            <ChannelMark person={person} linkStatus={linkStatuses[person.id] ?? 'unbekannt'} deviceCount={deviceCounts[person.id]} />
                            <span className="ml-auto text-sm text-muted-foreground">{linkStatusLabels[linkStatuses[person.id] ?? 'unbekannt']}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
