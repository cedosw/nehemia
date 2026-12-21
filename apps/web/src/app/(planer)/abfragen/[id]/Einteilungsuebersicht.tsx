'use client'

import type { RoleModel } from '@repo/api-client'
import { Check, MessageSquare, TriangleAlert, X } from 'lucide-react'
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
    answerOf,
    answerOption,
    assignedRoleIds,
    channelSigns,
    commentOf,
    completeCount,
    eventsByStart,
    eventTitle,
    pauseText,
    isMissingAnswer,
    ownRoleIdsOf,
    personName,
    personsAsked,
    personsByName,
    personsToRemind,
    reminderResultText,
    responseStatusLabels,
    roleAbbreviations,
    roleNamesById,
    unfilledMandatoryRoleIds,
    warningTextsForCell,
    type Planning,
} from './planungsansicht'
import type { ActionResult } from '@/api/actionResult'

type Props = {
    initialPlanning: Planning
    roles: RoleModel[]
    ownRoleIdsByPerson: Record<string, string[]>
}

type CellTarget = { eventId: string; personId: string }

export function Einteilungsuebersicht({ initialPlanning, roles, ownRoleIdsByPerson }: Props) {
    const [planning, setPlanning] = useState(initialPlanning)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [reminderResult, setReminderResult] = useState<string>()
    const [onlyMissing, setOnlyMissing] = useState(false)
    const [focusedEventId, setFocusedEventId] = useState<string>()
    const [cellTarget, setCellTarget] = useState<CellTarget>()
    const [isPending, startTransition] = useTransition()

    const events = eventsByStart(planning)
    const persons = personsByName(planning).filter((person) => !onlyMissing || isMissingAnswer(person))
    const abbreviations = roleAbbreviations(roles)
    const roleNames = roleNamesById(roles)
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
                setReminderResult(undefined)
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

    return (
        <div className="space-y-4" aria-busy={isPending}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="font-heading text-2xl">{planning.request.title}</h1>
                <span className="text-sm">
                    {completeCount(planning)} von {personsAsked(planning).length} vollständig
                </span>
                <span className="text-sm text-muted-foreground">
                    Frist {formatDateWithWeekday(planning.request.deadline)}, {formatTime(planning.request.deadline)}
                </span>
                <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={onlyMissing} onCheckedChange={(isChecked) => setOnlyMissing(isChecked === true)} aria-label="nur Mitarbeiter mit fehlenden Antworten" />
                    <span>nur Mitarbeiter mit fehlenden Antworten</span>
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
                                        Die Verfügbarkeiten werden eingefroren und die Abfrage verschwindet bei den Mitarbeitern. Diensteinteilungen bleiben änderbar.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                                    <AlertDialogAction disabled={isPending} onClick={() => apply(() => closeRequestAction(planning.request.id))}>Abfrage abschließen</AlertDialogAction>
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
                    onClose={() => setFocusedEventId(undefined)}
                    onToggle={(personId, role, isAssigned) => toggleAssignment(focusedEvent.id, personId, role, isAssigned)}
                />
            )}
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-border text-left align-bottom">
                            <th className="min-w-56 p-2 font-medium">Mitarbeiter</th>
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
                                                <span className="flex items-center gap-1 text-xs font-medium text-verfuegbar-ja-foreground">
                                                    <Check className="size-3" aria-hidden="true" />
                                                    besetzt
                                                </span>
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
                            const pause = pauseText(person)
                            return (
                                <tr key={person.id} className="border-b border-border last:border-b-0 align-top">
                                    <th scope="row" className="p-2 text-left font-normal">
                                        <div className="flex items-center gap-2">
                                            <span title={channel.explanation} aria-label={channel.explanation}>
                                                <channel.Icon className="size-4" aria-hidden="true" />
                                            </span>
                                            <span className="font-medium">{personName(person)}</span>
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {[...ownRoleIdsOf(ownRoleIdsByPerson, person.id)].map((roleId) => roleNames.get(roleId)).filter(Boolean).join(', ')}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {pause ?? responseStatusLabels[person.responseStatus]}
                                            {pause && `, ${responseStatusLabels[person.responseStatus]}`}
                                        </div>
                                        {person.generalComment && (
                                            <div className="flex max-w-56 items-center gap-1 text-xs text-muted-foreground" title={person.generalComment}>
                                                <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
                                                <span className="truncate">{person.generalComment}</span>
                                            </div>
                                        )}
                                    </th>
                                    {events.map((event) => {
                                        const answer = answerOf(person, event.id)
                                        const option = answerOption(answer)
                                        const warnings = warningTextsForCell(planning, event.id, person.id, roleNames)
                                        return (
                                            <td key={event.id} className="p-1">
                                                <div className={`rounded-md ${option.className}`}>
                                                    <button
                                                        type="button"
                                                        className="block w-full p-1.5 text-left"
                                                        aria-label={`${personName(person)}, ${formatDateWithWeekday(event.startTime)}: ${option.label}`}
                                                        onClick={() => setCellTarget({ eventId: event.id, personId: person.id })}
                                                    >
                                                        <span className="block text-xs">
                                                            {option.label}
                                                            {commentOf(person, event.id) && <MessageSquare className="ml-1 inline size-3" aria-label="Kommentar" />}
                                                        </span>
                                                    </button>
                                                    <ul className="flex flex-wrap gap-1 px-1.5 pb-1.5 empty:hidden">
                                                        {assignedRoleIds(planning, event.id, person.id).map((roleId) => {
                                                            const role = roles.find((candidate) => candidate.id === roleId)
                                                            return (
                                                                role && (
                                                                    <li key={roleId} className="group/assignment flex items-center rounded-sm bg-card pl-1.5 font-medium text-card-foreground">
                                                                        {abbreviations.get(roleId)}
                                                                        <button
                                                                            type="button"
                                                                            className="flex size-5 items-center justify-center opacity-0 transition-opacity group-hover/assignment:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 disabled:pointer-events-none"
                                                                            aria-label={`Einteilung ${personName(person)} als ${role.name} entfernen`}
                                                                            disabled={isPending}
                                                                            onClick={() => toggleAssignment(event.id, person.id, role, true)}
                                                                        >
                                                                            <X className="size-3" aria-hidden="true" />
                                                                        </button>
                                                                    </li>
                                                                )
                                                            )
                                                        })}
                                                    </ul>
                                                </div>
                                                {warnings.map((warning) => (
                                                    <p key={warning} className="mt-1 flex items-center gap-1 rounded-md bg-warnung px-1.5 py-0.5 text-xs text-warnung-foreground">
                                                        <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />
                                                        {warning}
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
                                    {formatDateWithWeekday(targetEvent.startTime)}, {eventTitle(targetEvent)}: {answerOption(answerOf(targetPerson, targetEvent.id)).label}
                                </DialogDescription>
                            </DialogHeader>
                            {commentOf(targetPerson, targetEvent.id) && <p className="flex items-center gap-1 text-sm">
                                    <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
                                    {commentOf(targetPerson, targetEvent.id)}
                                </p>}
                            <RollenKnoepfe
                                roles={roles}
                                ownRoleIds={ownRoleIdsOf(ownRoleIdsByPerson, targetPerson.id)}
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
