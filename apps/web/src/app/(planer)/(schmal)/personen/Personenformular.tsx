'use client'

import type { PersonModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Field } from '@repo/ui/components/Field'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
import { Button } from '@repo/ui/components/ui/button'
import { Checkbox } from '@repo/ui/components/ui/checkbox'
import { Input } from '@repo/ui/components/ui/input'
import { Textarea } from '@repo/ui/components/ui/textarea'
import type { MinistryWithRoles } from '../bereiche/Bereichsverwaltung'
import { createPersonAction, updatePersonAction } from './actions'
import { initialPersonValues, type PersonFormValues } from './personInput'
import { useAction } from './useAction'

export function Personenformular({ person, ministries }: { person?: PersonModel; ministries: MinistryWithRoles[] }) {
    const router = useRouter()
    const [values, setValues] = useState(() => initialPersonValues(person))
    const { errorMessage, isPending, run } = useAction()

    const change = (field: keyof PersonFormValues) => (changeEvent: { target: { value: string } }) => setValues((current) => ({ ...current, [field]: changeEvent.target.value }))

    const toggleRole = (roleId: string, isChecked: boolean) =>
        setValues((current) => ({ ...current, roleIds: isChecked ? [...current.roleIds, roleId] : current.roleIds.filter((id) => id !== roleId) }))

    return (
        <form
            className="max-w-xl space-y-4"
            aria-busy={isPending}
            onSubmit={(submitEvent) => {
                submitEvent.preventDefault()
                run(
                    () => (person ? updatePersonAction(person, values) : createPersonAction(values)),
                    () => router.push('/personen')
                )
            }}
        >
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Vorname">
                    <Input value={values.firstName} onChange={change('firstName')} required />
                </Field>
                <Field label="Nachname">
                    <Input value={values.lastName} onChange={change('lastName')} required />
                </Field>
            </div>
            <Field label="Geburtsdatum">
                <Input type="date" value={values.birthdate} onChange={change('birthdate')} />
            </Field>
            <Field label="E-Mail-Adressen (eine pro Zeile)">
                <Textarea value={values.emailAddresses} onChange={change('emailAddresses')} />
            </Field>
            <Field label="Telefonnummern (eine pro Zeile)">
                <Textarea value={values.phoneNumbers} onChange={change('phoneNumbers')} />
            </Field>
            <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox checked={values.isMember} onCheckedChange={(isMember) => setValues((current) => ({ ...current, isMember }))} aria-label="Mitglied der Gemeinde" />
                Mitglied der Gemeinde
            </label>
            <fieldset id="rollen" className="space-y-3">
                <legend className="text-sm font-medium">Rollen</legend>
                {ministries.map(({ ministry, roles }) => (
                    <div key={ministry.id} role="group" aria-label={ministry.name} className="space-y-1">
                        <p className="text-sm text-muted-foreground">{ministry.name}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {roles.map((role) => (
                                <label key={role.id} className="flex items-center gap-2 text-sm">
                                    <Checkbox
                                        aria-label={`${ministry.name}: ${role.name}`}
                                        checked={values.roleIds.includes(role.id)}
                                        onCheckedChange={(isChecked) => toggleRole(role.id, isChecked)}
                                    />
                                    {role.name}
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </fieldset>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    Person speichern
                </Button>
                <Button type="button" variant="ghost" onClick={() => router.push('/personen')}>
                    Abbrechen
                </Button>
            </div>
        </form>
    )
}
