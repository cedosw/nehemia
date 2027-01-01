'use client'

import type { AccountAccessPasswordModel, MinistryModel, PersonModel, PersonPermissionsModel, UserModel } from '@repo/api-client'
import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { ChoicePill } from '@repo/ui/components/ChoicePill'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { changeUserStatusAction, replacePersonPermissionsAction } from './actions'
import { AccountAccessSection } from './AccountAccessSection'
import { fullName } from './personInput'
import { useAction } from './useAction'

const statusChips = {
    INVITED: { label: 'Eingeladen', variant: 'neutral' },
    ACTIVE: { label: 'Aktiv', variant: 'erfolg' },
    LOCKED: { label: 'Gesperrt', variant: 'warnung' },
    ARCHIVED: { label: 'Archiviert', variant: 'neutral' },
} as const satisfies Record<UserModel['status'], { label: string; variant: string }>

function isSameSelection(first: ReturnType<typeof selectionOf>, second: ReturnType<typeof selectionOf>) {
    return (
        first.managesNehemia === second.managesNehemia &&
        first.plannableMinistryIds.length === second.plannableMinistryIds.length &&
        first.plannableMinistryIds.every((id) => second.plannableMinistryIds.includes(id))
    )
}

function ministryNamesOf(person: PersonModel) {
    return [...new Set(person.roles.map((role) => role.ministry.name))].join(', ')
}

function selectionOf({ managesNehemia, plannableMinistryIds }: PersonPermissionsModel) {
    return { managesNehemia, plannableMinistryIds }
}

export function AccessSection({
    person,
    ministries,
    initialPermissions,
}: {
    person: PersonModel
    ministries: Pick<MinistryModel, 'id' | 'name'>[]
    initialPermissions: PersonPermissionsModel
}) {
    const [permissions, setPermissions] = useState(initialPermissions)
    const [selection, setSelection] = useState(() => selectionOf(initialPermissions))
    const [asksToGrantAdministration, setAsksToGrantAdministration] = useState(false)
    const [notice, setNotice] = useState<string>()
    const [credentials, setCredentials] = useState<AccountAccessPasswordModel>()
    const [accountState, setAccountState] = useState<'setUp' | 'missing'>()
    const { errorMessage, isPending, run } = useAction()
    const section = useRef<HTMLDivElement>(null)

    const { user, isAdminBySetup, isOwnUser } = permissions
    const hasBoundAccount = accountState === 'setUp' || (accountState !== 'missing' && Boolean(user?.keycloakId))
    const lacksEmailAddress = !hasBoundAccount && person.emailAddresses.length === 0
    const hasPermission = isAdminBySetup || permissions.managesNehemia || permissions.plannableMinistryIds.length > 0
    const keepsOwnAdministration = isOwnUser && permissions.managesNehemia
    const isBlocked = user?.status === 'LOCKED' || user?.status === 'ARCHIVED'
    const maySignIn = user !== null && !isBlocked && hasPermission
    const cannotBeGranted = (isGranted: boolean) => lacksEmailAddress && !isGranted
    const currentEmailAddress = person.emailAddresses.find((emailAddress) => emailAddress.trim() !== '')
    const hasOutdatedSignInEmail = currentEmailAddress !== undefined && currentEmailAddress.toLowerCase() !== user?.email.toLowerCase()

    const showCredentials = (created: AccountAccessPasswordModel | undefined) => {
        setCredentials(created)
        if (created) {
            setAccountState('setUp')
        }
    }

    const changeStatus = (current: UserModel, status: UserModel['status']) =>
        run(
            () => changeUserStatusAction(current, status),
            (changed) => {
                setNotice(undefined)
                setCredentials(undefined)
                setAccountState(undefined)
                if (changed.status === 'ARCHIVED') {
                    const withoutPermissions = { managesNehemia: false, plannableMinistryIds: [] }
                    setPermissions((previous) => ({ ...previous, ...withoutPermissions, isAdminBySetup: false, user: changed }))
                    setSelection(withoutPermissions)
                } else {
                    setPermissions((previous) => ({ ...previous, user: changed }))
                }
            }
        )

    const save = () =>
        run(
            () => replacePersonPermissionsAction(person.id, selection),
            (saved) => {
                setPermissions(saved)
                setSelection(selectionOf(saved))
                setNotice('Berechtigungen gespeichert.')
            }
        )

    const changeAdministration = (isChecked: boolean) => {
        setNotice(undefined)
        if (isChecked && !permissions.managesNehemia) {
            setAsksToGrantAdministration(true)
        } else {
            setSelection((current) => ({ ...current, managesNehemia: isChecked }))
        }
    }

    const changePlanning = (ministryId: string, isChecked: boolean) => {
        setNotice(undefined)
        setSelection((current) => ({
            ...current,
            plannableMinistryIds: isChecked ? [...current.plannableMinistryIds, ministryId] : current.plannableMinistryIds.filter((id) => id !== ministryId),
        }))
    }

    const archiveDescription = (
        <>
            Alle Zugänge werden widerrufen und alle Berechtigungen entzogen.
            {person.roles.length > 0 && (
                <>
                    {' '}
                    {fullName(person)} hat noch Rollen in {ministryNamesOf(person)}. Mitarbeit beenden?{' '}
                    <a href="#rollen" className="text-primary underline">
                        Zu den Rollen
                    </a>
                </>
            )}
        </>
    )

    return (
        <Card ref={section} tabIndex={-1} role="region" aria-labelledby="access-title" aria-busy={isPending}>
            <CardHeader>
                <CardTitle id="access-title">Zugang</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {errorMessage && (
                    <Notice variant="fehler">{errorMessage}</Notice>
                )}
                {notice && (
                    <Notice role="status">{notice}</Notice>
                )}
                {user && (
                    <>
                        <p>
                            <span className="sr-only">Status: </span>
                            <Chip variant={statusChips[user.status].variant}>
                                {user.status === 'ACTIVE' && <Check aria-hidden="true" />}
                                {statusChips[user.status].label}
                            </Chip>
                        </p>
                        {isOwnUser ? (
                            <p className="text-sm text-muted-foreground">Den eigenen Zugang kannst du nicht sperren oder archivieren.</p>
                        ) : (
                            <div className="flex flex-wrap items-center gap-2">
                                {user.status === 'LOCKED' && (
                                    <Button variant="outline" onClick={() => changeStatus(user, 'ACTIVE')}>
                                        Entsperren
                                    </Button>
                                )}
                                {(user.status === 'ACTIVE' || user.status === 'INVITED') && (
                                    <Button variant="outline" onClick={() => changeStatus(user, 'LOCKED')}>
                                        Sperren
                                    </Button>
                                )}
                                {user.status === 'ARCHIVED' ? (
                                    <Button variant="outline" onClick={() => changeStatus(user, 'ACTIVE')}>
                                        Zurückholen
                                    </Button>
                                ) : (
                                    <ConfirmDialog
                                        triggerLabel="Archivieren"
                                        title={`${fullName(person)} archivieren?`}
                                        description={archiveDescription}
                                        confirmLabel="Archivieren"
                                        destructive
                                        focusAfterConfirm={section}
                                        onConfirm={() => changeStatus(user, 'ARCHIVED')}
                                    />
                                )}
                            </div>
                        )}
                    </>
                )}
                <fieldset>
                    <legend className="mb-2 text-sm font-medium">Berechtigungen</legend>
                    <div className="flex flex-col items-start gap-2">
                        <ChoicePill
                            type="checkbox"
                            aria-label="Nehemia verwalten"
                            checked={isAdminBySetup || selection.managesNehemia}
                            disabled={isAdminBySetup || keepsOwnAdministration || cannotBeGranted(permissions.managesNehemia)}
                            onChange={(changeEvent) => changeAdministration(changeEvent.target.checked)}
                        >
                            Nehemia verwalten
                        </ChoicePill>
                        {isAdminBySetup && <p className="text-sm text-muted-foreground">Bei der Einrichtung von Nehemia als Admin festgelegt, hier nicht änderbar.</p>}
                        {!isAdminBySetup && keepsOwnAdministration && <p className="text-sm text-muted-foreground">Dir selbst kannst du „Nehemia verwalten“ nicht entziehen.</p>}
                        {ministries.map((ministry) => (
                            <ChoicePill
                                key={ministry.id}
                                type="checkbox"
                                aria-label={`${ministry.name} planen`}
                                checked={selection.plannableMinistryIds.includes(ministry.id)}
                                disabled={cannotBeGranted(permissions.plannableMinistryIds.includes(ministry.id))}
                                onChange={(changeEvent) => changePlanning(ministry.id, changeEvent.target.checked)}
                            >
                                {ministry.name} planen
                            </ChoicePill>
                        ))}
                    </div>
                </fieldset>
                {lacksEmailAddress && <Notice>Trage zuerst eine E-Mail-Adresse ein, um Berechtigungen zu vergeben.</Notice>}
                {hasPermission && !hasBoundAccount && user && (
                    <Notice>
                        {fullName(person)} hat noch keine Anmeldung. Anmelde-Adresse wird {user.email}.
                        {hasOutdatedSignInEmail && ` Die Person hat inzwischen die Adresse ${currentEmailAddress}. Erneutes Speichern übernimmt sie, sofern sie frei ist.`}
                    </Notice>
                )}
                <Button variant="outline" onClick={save} disabled={isPending || (lacksEmailAddress && !hasPermission)}>
                    Berechtigungen speichern
                </Button>
                {user && (
                    <AccountAccessSection
                        personId={person.id}
                        name={fullName(person)}
                        credentials={credentials}
                        onCredentials={showCredentials}
                        onAccountMissing={() => setAccountState('missing')}
                        offersSetup={maySignIn && !hasBoundAccount}
                        offersNewPassword={maySignIn && hasBoundAccount && !isOwnUser}
                        hasUnsavedPermissions={!isSameSelection(selection, selectionOf(permissions))}
                    />
                )}
                <ConfirmDialog
                    open={asksToGrantAdministration}
                    onOpenChange={setAsksToGrantAdministration}
                    title={`${fullName(person)} Nehemia verwalten lassen?`}
                    description="Die Person darf dann alles, auch Berechtigungen vergeben."
                    confirmLabel="Einschalten"
                    onConfirm={() => setSelection((current) => ({ ...current, managesNehemia: true }))}
                />
            </CardContent>
        </Card>
    )
}
