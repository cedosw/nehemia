'use client'

import type { MinistryModel, RoleModel } from '@repo/api-client'
import { useRef, useState, useTransition, type RefObject } from 'react'
import type { ActionResult } from '@/api/actionResult'
import { Chip } from '@repo/ui/components/Chip'
import { ChoicePill } from '@repo/ui/components/ChoicePill'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { Input } from '@repo/ui/components/ui/input'
import { createMinistryAction, createRoleAction, deleteMinistryAction, deleteRoleAction, renameMinistryAction, updateRoleAction } from './actions'

export type MinistryWithRoles = { ministry: MinistryModel; roles: RoleModel[] }

type ChangeEntry = (change: (current: MinistryWithRoles) => MinistryWithRoles) => void

type RunAction = <T>(request: Promise<ActionResult<T>>, onSuccess: (data: T) => void) => Promise<boolean>

function NameForm({
    label,
    initialName = '',
    submitLabel,
    onSubmit,
    onCancel,
}: {
    label: string
    initialName?: string
    submitLabel: string
    onSubmit: (name: string) => Promise<boolean>
    onCancel?: () => void
}) {
    const [name, setName] = useState(initialName)
    return (
        <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={async (event) => {
                event.preventDefault()
                if (await onSubmit(name.trim())) {
                    setName(initialName)
                }
            }}
        >
            <div className="w-56">
                <Field label={label}>
                    <Input value={name} onChange={(event) => setName(event.target.value)} required />
                </Field>
            </div>
            <Button type="submit" variant="secondary">
                {submitLabel}
            </Button>
            {onCancel && (
                <Button type="button" variant="ghost" onClick={onCancel}>
                    Abbrechen
                </Button>
            )}
        </form>
    )
}

function RoleRow({
    role,
    ministryCard,
    runAction,
    onChanged,
    onDeleted,
}: {
    role: RoleModel
    ministryCard: RefObject<HTMLDivElement | null>
    runAction: RunAction
    onChanged: (role: RoleModel) => void
    onDeleted: () => void
}) {
    const [isRenaming, setIsRenaming] = useState(false)
    const update = (changes: { name: string; mandatory: boolean }) =>
        runAction(updateRoleAction(role.ministryId, role.id, changes), (updated) => {
            onChanged(updated)
            setIsRenaming(false)
        })
    return (
        <li className="flex flex-wrap items-center gap-3 py-2">
            {isRenaming ? (
                <NameForm
                    label={`Neuer Name für Rolle ${role.name}`}
                    initialName={role.name}
                    submitLabel="Speichern"
                    onSubmit={(name) => update({ name, mandatory: role.mandatory })}
                    onCancel={() => setIsRenaming(false)}
                />
            ) : (
                <>
                    <div className="min-w-32">
                        <Chip variant="rolle">{role.name}</Chip>
                    </div>
                    <ChoicePill
                        type="checkbox"
                        aria-label={`${role.name} ist Pflichtrolle`}
                        checked={role.mandatory}
                        onChange={(event) => update({ name: role.name, mandatory: event.target.checked })}
                    >
                        Pflichtrolle
                    </ChoicePill>
                    <Button variant="ghost" onClick={() => setIsRenaming(true)} aria-label={`Rolle ${role.name} umbenennen`}>
                        Umbenennen
                    </Button>
                    <DeleteWithConfirm subject={`Rolle ${role.name}`} focusAfterConfirm={ministryCard} onConfirm={() => runAction(deleteRoleAction(role.ministryId, role.id), onDeleted)} />
                </>
            )}
        </li>
    )
}

function MinistryCard({
    entry,
    overview,
    runAction,
    onChange,
    onDeleted,
}: {
    entry: MinistryWithRoles
    overview: RefObject<HTMLDivElement | null>
    runAction: RunAction
    onChange: ChangeEntry
    onDeleted: () => void
}) {
    const { ministry, roles } = entry
    const [isRenaming, setIsRenaming] = useState(false)
    const card = useRef<HTMLDivElement>(null)
    return (
        <Card ref={card} tabIndex={-1} role="group" aria-label={`Bereich ${ministry.name}`}>
            <CardHeader className="flex flex-wrap items-center gap-3">
                {isRenaming ? (
                    <NameForm
                        label={`Neuer Name für Bereich ${ministry.name}`}
                        initialName={ministry.name}
                        submitLabel="Speichern"
                        onSubmit={(name) =>
                            runAction(renameMinistryAction(ministry.id, name), (renamed) => {
                                onChange((current) => ({ ...current, ministry: renamed }))
                                setIsRenaming(false)
                            })
                        }
                        onCancel={() => setIsRenaming(false)}
                    />
                ) : (
                    <>
                        <CardTitle>{ministry.name}</CardTitle>
                        <Button variant="ghost" onClick={() => setIsRenaming(true)} aria-label={`Bereich ${ministry.name} umbenennen`}>
                            Umbenennen
                        </Button>
                        <DeleteWithConfirm subject={`Bereich ${ministry.name}`} focusAfterConfirm={overview} onConfirm={() => runAction(deleteMinistryAction(ministry.id), onDeleted)} />
                    </>
                )}
            </CardHeader>
            <CardContent className="space-y-2">
                <ul className="divide-y divide-border">
                    {roles.map((role) => (
                        <RoleRow
                            key={role.id}
                            role={role}
                            ministryCard={card}
                            runAction={runAction}
                            onChanged={(changed) => onChange((current) => ({ ...current, roles: current.roles.map((r) => (r.id === changed.id ? changed : r)) }))}
                            onDeleted={() => onChange((current) => ({ ...current, roles: current.roles.filter((r) => r.id !== role.id) }))}
                        />
                    ))}
                </ul>
                <NameForm
                    label={`Neue Rolle in ${ministry.name}`}
                    submitLabel="Rolle anlegen"
                    onSubmit={(name) => runAction(createRoleAction(ministry.id, name), (created) => onChange((current) => ({ ...current, roles: [...current.roles, created] })))}
                />
            </CardContent>
        </Card>
    )
}

export function Bereichsverwaltung({ initialMinistries }: { initialMinistries: MinistryWithRoles[] }) {
    const [entries, setEntries] = useState(initialMinistries)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const overview = useRef<HTMLDivElement>(null)

    const runAction: RunAction = (request, onSuccess) =>
        new Promise((resolve) => {
            startTransition(async () => {
                const result = await request
                if (result.ok) {
                    setErrorMessage(undefined)
                    onSuccess(result.data)
                } else {
                    setErrorMessage(result.message)
                }
                resolve(result.ok)
            })
        })

    return (
        <div ref={overview} tabIndex={-1} role="region" aria-label="Bereiche" className="space-y-6" aria-busy={isPending}>
            <p className="text-sm text-muted-foreground">Fehlt eine Pflichtrolle bei einer Veranstaltung, warnt die Einteilungsübersicht.</p>
            {errorMessage && (
                <Notice variant="fehler">{errorMessage}</Notice>
            )}
            {entries.length === 0 && <EmptyState>Noch keine Bereiche.</EmptyState>}
            {entries.map((entry) => (
                <MinistryCard
                    key={entry.ministry.id}
                    entry={entry}
                    overview={overview}
                    runAction={runAction}
                    onChange={(change) => setEntries((current) => current.map((e) => (e.ministry.id === entry.ministry.id ? change(e) : e)))}
                    onDeleted={() => setEntries((current) => current.filter((e) => e.ministry.id !== entry.ministry.id))}
                />
            ))}
            <NameForm
                label="Name des neuen Bereichs"
                submitLabel="Bereich anlegen"
                onSubmit={(name) => runAction(createMinistryAction(name), (ministry) => setEntries((current) => [...current, { ministry, roles: [] }]))}
            />
        </div>
    )
}
