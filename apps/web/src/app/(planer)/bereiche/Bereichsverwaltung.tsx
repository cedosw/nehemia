'use client'

import type { AreaModel, RoleModel } from '@repo/api-client'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
    createAreaAction,
    createRoleAction,
    deleteAreaAction,
    deleteRoleAction,
    renameAreaAction,
    updateRoleAction,
    type ActionResult,
} from './actions'

export type AreaWithRoles = { area: AreaModel; roles: RoleModel[] }

type Perform = <T>(request: Promise<ActionResult<T>>, onSuccess: (data: T) => void) => Promise<boolean>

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
            className="flex flex-wrap items-center gap-2"
            onSubmit={async (event) => {
                event.preventDefault()
                if (await onSubmit(name.trim())) {
                    setName(initialName)
                }
            }}
        >
            <Input
                aria-label={label}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-56"
                required
            />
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
    perform,
    onChanged,
    onDeleted,
}: {
    role: RoleModel
    perform: Perform
    onChanged: (role: RoleModel) => void
    onDeleted: () => void
}) {
    const [isRenaming, setIsRenaming] = useState(false)
    const update = (changes: { name: string; mandatory: boolean }) =>
        perform(updateRoleAction(role.areaId, role.id, changes), (updated) => {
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
                    <span className="min-w-32 font-medium">{role.name}</span>
                    <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                            aria-label={`${role.name} ist Pflichtrolle`}
                            checked={role.mandatory}
                            onCheckedChange={(mandatory) => update({ name: role.name, mandatory })}
                        />
                        Pflichtrolle
                    </label>
                    <Button variant="ghost" onClick={() => setIsRenaming(true)} aria-label={`Rolle ${role.name} umbenennen`}>
                        Umbenennen
                    </Button>
                    <Button
                        variant="ghost"
                        className="text-destructive"
                        aria-label={`Rolle ${role.name} löschen`}
                        onClick={() => perform(deleteRoleAction(role.areaId, role.id), onDeleted)}
                    >
                        Löschen
                    </Button>
                </>
            )}
        </li>
    )
}

function AreaCard({
    entry,
    perform,
    onChange,
    onDeleted,
}: {
    entry: AreaWithRoles
    perform: Perform
    onChange: (entry: AreaWithRoles) => void
    onDeleted: () => void
}) {
    const { area, roles } = entry
    const [isRenaming, setIsRenaming] = useState(false)
    return (
        <Card>
            <CardHeader className="flex flex-wrap items-center gap-3">
                {isRenaming ? (
                    <NameForm
                        label={`Neuer Name für Bereich ${area.name}`}
                        initialName={area.name}
                        submitLabel="Speichern"
                        onSubmit={(name) =>
                            perform(renameAreaAction(area.id, name), (renamed) => {
                                onChange({ area: renamed, roles })
                                setIsRenaming(false)
                            })
                        }
                        onCancel={() => setIsRenaming(false)}
                    />
                ) : (
                    <>
                        <CardTitle className="text-lg">{area.name}</CardTitle>
                        <Button variant="ghost" onClick={() => setIsRenaming(true)} aria-label={`Bereich ${area.name} umbenennen`}>
                            Umbenennen
                        </Button>
                        <Button
                            variant="ghost"
                            className="text-destructive"
                            aria-label={`Bereich ${area.name} löschen`}
                            onClick={() => perform(deleteAreaAction(area.id), onDeleted)}
                        >
                            Löschen
                        </Button>
                    </>
                )}
            </CardHeader>
            <CardContent className="space-y-2">
                <ul className="divide-y divide-border">
                    {roles.map((role) => (
                        <RoleRow
                            key={role.id}
                            role={role}
                            perform={perform}
                            onChanged={(changed) =>
                                onChange({ area, roles: roles.map((r) => (r.id === changed.id ? changed : r)) })
                            }
                            onDeleted={() => onChange({ area, roles: roles.filter((r) => r.id !== role.id) })}
                        />
                    ))}
                </ul>
                <NameForm
                    label={`Neue Rolle in ${area.name}`}
                    submitLabel="Rolle anlegen"
                    onSubmit={(name) =>
                        perform(createRoleAction(area.id, name), (created) =>
                            onChange({ area, roles: [...roles, created] }),
                        )
                    }
                />
            </CardContent>
        </Card>
    )
}

export function Bereichsverwaltung({ initialAreas }: { initialAreas: AreaWithRoles[] }) {
    const [entries, setEntries] = useState(initialAreas)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const perform: Perform = (request, onSuccess) =>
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
        <div className="space-y-4" aria-busy={isPending}>
            <p className="text-sm text-muted-foreground">
                Fehlt eine Pflichtrolle bei einer Veranstaltung, warnt die Einteilungsübersicht.
            </p>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            {entries.map((entry) => (
                <AreaCard
                    key={entry.area.id}
                    entry={entry}
                    perform={perform}
                    onChange={(changed) =>
                        setEntries((current) => current.map((e) => (e.area.id === changed.area.id ? changed : e)))
                    }
                    onDeleted={() => setEntries((current) => current.filter((e) => e.area.id !== entry.area.id))}
                />
            ))}
            <NameForm
                label="Name des neuen Bereichs"
                submitLabel="Bereich anlegen"
                onSubmit={(name) =>
                    perform(createAreaAction(name), (area) =>
                        setEntries((current) => [...current, { area, roles: [] }]),
                    )
                }
            />
        </div>
    )
}
