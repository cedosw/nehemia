'use client'

import type { RoleModel } from '@repo/api-client'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { assignAction, closeRequestAction, remindAction, unassignAction } from './actions'
import { Fokusleiste } from './Fokusleiste'
import { RollenKnoepfe } from './RollenKnoepfe'
import {
    answerLabels,
    answerOf,
    assignedRoleIds,
    channelSigns,
    commentOf,
    completeCount,
    eventsByStart,
    personName,
    personsByName,
    personsToRemind,
    reminderResultText,
    responseStatusLabels,
    roleAbbreviations,
    rolesOwnFirst,
    unfilledMandatoryRoleIds,
    warningTextsForCell,
    type Answer,
    type Planning,
    type PlanningEvent,
    type PlanningPerson,
} from './planungsansicht'
import type { ActionResult } from '@/api/actionResult'

type Props = {
    initialPlanning: Planning
    roles: RoleModel[]
    ownRoleIdsByPerson: Record<string, string[]>
}

type CellTarget = { eventId: string; personId: string }

const answerClasses: Record<Answer, string> = {
    YES: 'bg-verfuegbar-ja text-verfuegbar-ja-foreground',
    IF_NEEDED: 'bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground',
    NO: 'bg-verfuegbar-nein text-verfuegbar-nein-foreground',
    OPEN: 'bg-muted text-muted-foreground',
}

function eventTitle(event: PlanningEvent) {
    return event.name ?? event.type
}

function pauseText(person: PlanningPerson) {
    if (!person.pause) {
        return null
    }
    return person.pause.until ? `pausiert bis ${formatDateWithWeekday(`${person.pause.until}T00:00`)}` : 'pausiert'
}

export function Einteilungsuebersicht({ initialPlanning, roles, ownRoleIdsByPerson }: Props) {
    const [planning, setPlanning] = useState(initialPlanning)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [reminderResult, setReminderResult] = useState<string>()
    const [onlyMissing, setOnlyMissing] = useState(false)
    const [focusedEventId, setFocusedEventId] = useState<string>()
    const [cellTarget, setCellTarget] = useState<CellTarget>()
    const [isPending, startTransition] = useTransition()

    const events = eventsByStart(planning)
    const persons = personsByName(planning).filter((person) => !onlyMissing || person.responseStatus !== 'COMPLETE')
    const abbreviations = roleAbbreviations(roles)
    const roleNames = new Map(roles.map((role) => [role.id, role.name]))
    const isClosed = Boolean(planning.request.closedAt)
    const openCount = personsToRemind(planning).length
    const focusedEvent = events.find((event) => event.id === focusedEventId)
    const targetPerson = planning.persons.find((person) => person.id === cellTarget?.personId)
    const targetEvent = events.find((event) => event.id === cellTarget?.eventId)

    const apply = (action: () => Promise<ActionResult<Planning>>) =>
        startTransition(async () => {
            const result = await action()
            if (result.ok) {
                setPlanning(result.data)
                setErrorMessage(undefined)
            } else {
                setErrorMessage(result.message)
            }
        })

    const toggleAssignment = (eventId: string, personId: string, role: RoleModel, isAssigned: boolean) =>
        apply(() => (isAssigned ? unassignAction(planning.request.id, eventId, personId, role.id) : assignAction(planning.request.id, eventId, personId, role.id)))

    const remind = () =>
        startTransition(async () => {
            const result = await remindAction(planning.request.id)
            if (result.ok) {
                setReminderResult(reminderResultText(result.data))
                setErrorMessage(undefined)
            } else {
                setErrorMessage(result.message)
            }
        })

    const ownRoleIdsOf = (personId: string) => new Set(ownRoleIdsByPerson[personId] ?? [])

    return (
        <div className="space-y-4" aria-busy={isPending}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="font-heading text-2xl">{planning.request.title}</h1>
                <span className="text-sm">
                    {completeCount(planning)} von {planning.persons.length} vollständig
                </span>
                <span className="text-sm text-muted-foreground">
                    Frist {formatDateWithWeekday(planning.request.deadline)}, {formatTime(planning.request.deadline)}
                </span>
                <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={onlyMissing} onCheckedChange={(isChecked) => setOnlyMissing(isChecked === true)} aria-label="nur Musiker mit fehlenden Antworten" />
                    <span>nur Musiker mit fehlenden Antworten</span>
                </label>
                {!isClosed && (
                    <div className="ml-auto flex flex-wrap gap-2">
                        <Button type="button" variant="outline" disabled={isPending || openCount === 0} onClick={remind}>
                            Jetzt erinnern ({openCount} offen)
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger render={<Button type="button" disabled={isPending} />}>Abfrage abschließen</AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Abfrage abschließen?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Die Verfügbarkeiten werden eingefroren und die Abfrage verschwindet bei den Musikern. Diensteinteilungen bleiben änderbar.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => apply(() => closeRequestAction(planning.request.id))}>Abfrage abschließen</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                )}
            </div>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            {reminderResult && !isClosed && (
                <Alert>
                    <AlertDescription>{reminderResult}</AlertDescription>
                </Alert>
            )}
            {isClosed && (
                <Alert>
                    <AlertDescription>Abgeschlossen. Verfügbarkeiten sind eingefroren, Diensteinteilungen bleiben änderbar. Spätere Absagen laufen über Worshiptools.</AlertDescription>
                </Alert>
            )}
            {focusedEvent && (
                <Fokusleiste
                    planning={planning}
                    event={focusedEvent}
                    roles={roles}
                    ownRoleIdsByPerson={ownRoleIdsByPerson}
                    disabled={isPending}
                    onToggle={(personId, role, isAssigned) => toggleAssignment(focusedEvent.id, personId, role, isAssigned)}
                />
            )}
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-border text-left align-bottom">
                            <th className="min-w-56 p-2 font-medium">Musiker</th>
                            <th className="min-w-28 p-2 font-medium">
                                vorher
                                {planning.previousEvent && <span className="block text-xs font-normal text-muted-foreground">{formatDateWithWeekday(planning.previousEvent.event.startTime)}</span>}
                            </th>
                            {events.map((event) => {
                                const missingRoleIds = unfilledMandatoryRoleIds(planning, event.id)
                                return (
                                    <th key={event.id} className="min-w-32 p-1 font-normal">
                                        <Button type="button" variant="ghost" className="h-auto w-full flex-col items-start gap-0.5 whitespace-normal py-1 text-left" onClick={() => setFocusedEventId(event.id)}>
                                            <span className="font-medium">{formatDateWithWeekday(event.startTime)}</span>
                                            <span className="text-xs text-muted-foreground">{eventTitle(event)}</span>
                                            {missingRoleIds.length > 0 ? (
                                                <span className="text-xs font-medium text-destructive">ohne {missingRoleIds.map((roleId) => roleNames.get(roleId)).join(', ')}</span>
                                            ) : (
                                                <span className="text-xs font-medium text-verfuegbar-ja-foreground">✓ besetzt</span>
                                            )}
                                        </Button>
                                    </th>
                                )
                            })}
                            <th className="p-2 text-right font-medium">Einsätze</th>
                        </tr>
                    </thead>
                    <tbody>
                        {persons.map((person) => {
                            const channel = channelSigns[person.channel]
                            const previousRoleIds = planning.previousEvent?.assignments.filter((assignment) => assignment.personId === person.id).map((assignment) => assignment.roleId) ?? []
                            return (
                                <tr key={person.id} className="border-b border-border last:border-b-0 align-top">
                                    <th scope="row" className="p-2 text-left font-normal">
                                        <div className="flex items-center gap-2">
                                            <span title={channel.explanation} aria-label={channel.explanation}>
                                                {channel.sign}
                                            </span>
                                            <span className="font-medium">{personName(person)}</span>
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {(ownRoleIdsByPerson[person.id] ?? []).map((roleId) => roleNames.get(roleId)).filter(Boolean).join(', ')}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {pauseText(person) ?? responseStatusLabels[person.responseStatus]}
                                            {pauseText(person) && `, ${responseStatusLabels[person.responseStatus]}`}
                                        </div>
                                        {person.generalComment && (
                                            <div className="max-w-56 truncate text-xs text-muted-foreground" title={person.generalComment}>
                                                💬 {person.generalComment}
                                            </div>
                                        )}
                                    </th>
                                    <td className="p-2 text-xs text-muted-foreground">{previousRoleIds.map((roleId) => abbreviations.get(roleId)).join(', ')}</td>
                                    {events.map((event) => {
                                        const answer = answerOf(person, event.id)
                                        const warnings = warningTextsForCell(planning, event.id, person.id, roleNames)
                                        return (
                                            <td key={event.id} className="p-1">
                                                <button
                                                    type="button"
                                                    className={`w-full rounded-md p-1.5 text-left ${answerClasses[answer]}`}
                                                    aria-label={`${personName(person)}, ${formatDateWithWeekday(event.startTime)}: ${answerLabels[answer]}`}
                                                    onClick={() => setCellTarget({ eventId: event.id, personId: person.id })}
                                                >
                                                    <span className="block text-xs">{answerLabels[answer]}</span>
                                                    <span className="block font-medium">
                                                        {assignedRoleIds(planning, event.id, person.id).map((roleId) => abbreviations.get(roleId)).join(', ')}
                                                        {commentOf(person, event.id) && ' 💬'}
                                                    </span>
                                                </button>
                                                {warnings.map((warning) => (
                                                    <p key={warning} className="mt-1 rounded-md bg-warnung px-1.5 py-0.5 text-xs text-warnung-foreground">
                                                        ⚠ {warning}
                                                    </p>
                                                ))}
                                            </td>
                                        )
                                    })}
                                    <td className="p-2 text-right">{person.assignmentCount}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            <Dialog open={Boolean(cellTarget)} onOpenChange={(isOpen) => !isOpen && setCellTarget(undefined)}>
                <DialogContent>
                    {targetPerson && targetEvent && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{personName(targetPerson)}</DialogTitle>
                                <DialogDescription>
                                    {formatDateWithWeekday(targetEvent.startTime)}, {eventTitle(targetEvent)}: {answerLabels[answerOf(targetPerson, targetEvent.id)]}
                                </DialogDescription>
                            </DialogHeader>
                            {commentOf(targetPerson, targetEvent.id) && <p className="text-sm">💬 {commentOf(targetPerson, targetEvent.id)}</p>}
                            <RollenKnoepfe
                                roles={rolesOwnFirst(roles, ownRoleIdsOf(targetPerson.id))}
                                ownRoleIds={ownRoleIdsOf(targetPerson.id)}
                                assignedRoleIds={assignedRoleIds(planning, targetEvent.id, targetPerson.id)}
                                disabled={isPending}
                                onToggle={(role, isAssigned) => {
                                    toggleAssignment(targetEvent.id, targetPerson.id, role, isAssigned)
                                    setCellTarget(undefined)
                                }}
                            />
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
