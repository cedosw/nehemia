'use client'

import type { PersonModel } from '@repo/api-client'
import { Check, Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Field } from '@repo/ui/components/Field'
import { Initials } from '@repo/ui/components/Initials'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { SearchInput } from '@repo/ui/components/SearchInput'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'
import { Button } from '@repo/ui/components/ui/button'
import { pauseText } from '@/lib/pauseText'
import { fullName, rolesByMinistry } from './personInput'
import { personChannelDisplay, type LinkStatus, type PersonChannel } from './personChannel'

function LinkChip({ status }: { status: LinkStatus }) {
    if (status === 'valid') {
        return (
            <Chip variant="erfolg">
                <Check aria-hidden="true" />
                Gültig
            </Chip>
        )
    }
    return <Chip>{status === 'none' ? 'Kein Link' : 'Unbekannt'}</Chip>
}

function ChannelText({ channel }: { channel: PersonChannel | undefined }) {
    if (channel === undefined) {
        return <span className="text-muted-foreground">Unbekannt</span>
    }
    const { Icon, label } = personChannelDisplay[channel]
    return (
        <span className="whitespace-nowrap">
            <Icon aria-hidden="true" className="mr-2 inline size-4 align-text-bottom text-primary" />
            {label}
        </span>
    )
}

function RolesAndPause({ person }: { person: PersonModel }) {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {rolesByMinistry(person).map(([ministry, roles]) => (
                <div key={ministry} className="flex flex-wrap items-center gap-1">
                    <span className="text-muted-foreground">{ministry}</span>
                    {roles.map((role) => (
                        <Chip key={role} variant="rolle">
                            {role}
                        </Chip>
                    ))}
                </div>
            ))}
            {person.pause && <Chip variant="warnung">{pauseText(person.pause)}</Chip>}
        </div>
    )
}

export function PersonList({ persons, linkStatuses, channels }: { persons: PersonModel[]; linkStatuses: Record<string, LinkStatus>; channels: Record<string, PersonChannel> }) {
    const [search, setSearch] = useState('')
    const shown = persons
        .filter((person) => fullName(person).toLowerCase().includes(search.trim().toLowerCase()))
        .sort((first, second) => fullName(first).localeCompare(fullName(second), 'de'))

    return (
        <>
            <PageHeader
                title="Personen"
                actions={
                    <Button nativeButton={false} render={<Link href="/personen/neu" />}>
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        Person anlegen
                    </Button>
                }
            />
            <PageContent className="space-y-4">
                <div className="max-w-sm">
                    <Field label="Nach Name suchen">
                        <SearchInput value={search} onChange={(event) => setSearch(event.target.value)} />
                    </Field>
                    <p role="status" className="sr-only">
                        {search.trim() && `${shown.length} Treffer`}
                    </p>
                </div>
                {shown.length === 0 ? (
                    <EmptyState>{persons.length === 0 ? 'Noch keine Personen.' : 'Keine Personen gefunden.'}</EmptyState>
                ) : (
                    <Table aria-label="Personen">
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Bereiche und Rollen</TableHead>
                                <TableHead>Kanal</TableHead>
                                <TableHead>Persönlicher Link</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {shown.map((person) => (
                                <TableRow key={person.id}>
                                    <TableRowName
                                        link={<Link href={`/personen/${person.id}`}>{fullName(person)}</Link>}
                                        media={<Initials firstName={person.firstName} lastName={person.lastName} seed={person.id} />}
                                        description={person.emailAddresses[0] ?? 'keine E-Mail-Adresse'}
                                    />
                                    <TableCell className="basis-full">
                                        <RolesAndPause person={person} />
                                    </TableCell>
                                    <TableCell label="Kanal">
                                        <ChannelText channel={channels[person.id]} />
                                    </TableCell>
                                    <TableCell label="Link" className="md:whitespace-nowrap">
                                        <LinkChip status={linkStatuses[person.id] ?? 'unknown'} />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </PageContent>
        </>
    )
}
