'use client'

import type { PersonModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChoicePill } from '@repo/ui/components/ChoicePill'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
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

    const setMembership = (isMember: boolean) => setValues((current) => ({ ...current, isMember }))

    const toggleRole = (roleId: string, isChecked: boolean) =>
        setValues((current) => ({ ...current, roleIds: isChecked ? [...current.roleIds, roleId] : current.roleIds.filter((id) => id !== roleId) }))

    return (
        <form
            className="space-y-6"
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
                <Notice variant="fehler">{errorMessage}</Notice>
            )}
            <Card role="region" aria-labelledby="angaben-titel">
                <CardHeader>
                    <CardTitle id="angaben-titel">Angaben</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Vorname">
                            <Input value={values.firstName} onChange={change('firstName')} required />
                        </Field>
                        <Field label="Nachname">
                            <Input value={values.lastName} onChange={change('lastName')} required />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                        <Field label="Geburtsdatum">
                            <Input type="date" value={values.birthdate} onChange={change('birthdate')} />
                        </Field>
                        <div>
                            <ChoicePill type="checkbox" checked={values.isMember} onChange={(changeEvent) => setMembership(changeEvent.target.checked)}>
                                Mitglied der Gemeinde
                            </ChoicePill>
                        </div>
                    </div>
                    <Field label="E-Mail-Adressen (eine pro Zeile)">
                        <Textarea value={values.emailAddresses} onChange={change('emailAddresses')} />
                    </Field>
                    <Field label="Telefonnummern (eine pro Zeile)">
                        <Textarea value={values.phoneNumbers} onChange={change('phoneNumbers')} />
                    </Field>
                </CardContent>
            </Card>
            <Card id="rollen" role="group" aria-labelledby="rollen-titel">
                <CardHeader>
                    <CardTitle id="rollen-titel">Rollen</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {ministries.map(({ ministry, roles }) => (
                        <div key={ministry.id} role="group" aria-label={ministry.name} className="space-y-2">
                            <p className="text-sm text-muted-foreground">{ministry.name}</p>
                            <div className="flex flex-wrap gap-2">
                                {roles.map((role) => (
                                    <ChoicePill
                                        key={role.id}
                                        type="checkbox"
                                        aria-label={`${ministry.name}: ${role.name}`}
                                        checked={values.roleIds.includes(role.id)}
                                        onChange={(changeEvent) => toggleRole(role.id, changeEvent.target.checked)}
                                    >
                                        {role.name}
                                    </ChoicePill>
                                ))}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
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
