'use client'

import type { RoleModel } from '@repo/api-client'
import { Check, MessageSquare, TriangleAlert } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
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
} from '@repo/ui/components/ui/alert-dialog'
import { Button } from '@repo/ui/components/ui/button'
import { Checkbox } from '@repo/ui/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@repo/ui/components/ui/dialog'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { assignAction, closeRequestAction, remindAction, unassignAction } from './actions'
import { Fokusleiste } from './Fokusleiste'
import { RollenKnoepfe } from './RollenKnoepfe'
import { Zelle } from './Zelle'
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
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

type Props = {
    initialPlanning: Planning
    roles: RoleModel[]
    ownRoleIdsByPerson: Record<string, string[]>
}

type CellTarget = { eventId: string; personId: string }

const stickyColumn = 'sticky left-0 z-10 bg-card shadow-[1px_0_0] shadow-border'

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
        <>
            <PageHeader
                title={planning.request.title}
                backLink={backLinkTo(overviewPages.abfragen)}
                subtitle={
                    <p className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
                        <strong className="font-semibold">
                            {completeCount(planning)} von {personsAsked(planning).length} vollständig
                        </strong>
                        <span>
                            Frist {formatDateWithWeekday(planning.request.deadline)}, {formatTime(planning.request.deadline)}
                        </span>
                    </p>
                }
                actions={
                    !isClosed && (
                        <>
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
                                        <AlertDialogAction disabled={isPending} onClick={() => apply(() => closeRequestAction(planning.request.id))}>
                                            Abfrage abschließen
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )
                }
            />
            <PageContent className="space-y-4" aria-busy={isPending}>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                    <Checkbox checked={onlyMissing} onCheckedChange={(isChecked) => setOnlyMissing(isChecked === true)} aria-label="nur Mitarbeiter mit fehlenden Antworten" />
                    <span>nur Mitarbeiter mit fehlenden Antworten</span>
                </label>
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
                        <AlertDescription>
                            Abgeschlossen. Verfügbarkeiten sind eingefroren, Diensteinteilungen bleiben änderbar. Spätere Absagen laufen über Worshiptools.
                        </AlertDescription>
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
                <div className="relative scroll-pl-36 overflow-x-auto rounded-lg border border-border bg-card md:scroll-pl-56">
                    <table className="w-full border-collapse text-sm wrap-normal">
                        <thead>
                            <tr className="border-b border-border text-left align-bottom">
                                <th className={`${stickyColumn} min-w-36 p-2 font-medium md:min-w-56`}>Mitarbeiter</th>
                                {events.map((event) => {
                                    const missingRoleIds = unfilledMandatoryRoleIds(planning, event.id)
                                    return (
                                        <th key={event.id} className="w-36 min-w-36 p-1 font-normal">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                className="h-auto w-full flex-col items-start gap-0.5 rounded-lg px-2.5 py-1 text-left whitespace-normal"
                                                onClick={() => setFocusedEventId(event.id)}
                                            >
                                                <span className="font-medium">{formatDateWithWeekday(event.startTime)}</span>
                                                <span className="max-w-full text-xs text-muted-foreground wrap-anywhere">{eventTitle(event)}</span>
                                                {missingRoleIds.length > 0 ? (
                                                    <span className="text-xs font-medium text-destructive">
                                                        ohne {missingRoleIds.map((roleId) => roleNames.get(roleId)).join(', ')}
                                                    </span>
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
                                        <th scope="row" className={`${stickyColumn} p-1 text-left font-normal`}>
                                            <div className="min-h-18 w-36 overflow-hidden max-md:wrap-anywhere md:h-18 md:w-auto">
                                                <div className="flex items-center gap-2">
                                                    <span title={channel.explanation} aria-label={channel.explanation}>
                                                        <channel.Icon className="size-4" aria-hidden="true" />
                                                    </span>
                                                    <span className="font-medium">{personName(person)}</span>
                                                </div>
                                                <div className="max-w-56 truncate text-xs text-muted-foreground">
                                                    {[...ownRoleIdsOf(ownRoleIdsByPerson, person.id)]
                                                        .map((roleId) => roleNames.get(roleId))
                                                        .filter(Boolean)
                                                        .join(', ')}
                                                </div>
                                                <div className="max-w-56 truncate text-xs text-muted-foreground">
                                                    {pause ?? responseStatusLabels[person.responseStatus]}
                                                    {pause && `, ${responseStatusLabels[person.responseStatus]}`}
                                                </div>
                                                {person.generalComment && (
                                                    <div className="flex max-w-56 items-center gap-1 text-xs text-muted-foreground" title={person.generalComment}>
                                                        <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
                                                        <span className="truncate">{person.generalComment}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </th>
                                        {events.map((event) => {
                                            const assignedRoles = assignedRoleIds(planning, event.id, person.id).flatMap((roleId) => {
                                                const role = roles.find((candidate) => candidate.id === roleId)
                                                return role ? [{ role, abbreviation: abbreviations.get(roleId) ?? role.name }] : []
                                            })
                                            const ownRoleIds = [...ownRoleIdsOf(ownRoleIdsByPerson, person.id)]
                                            const soleOwnRole =
                                                ownRoleIds.length === 1 && assignedRoles.length === 0 ? roles.find((candidate) => candidate.id === ownRoleIds[0]) : undefined
                                            return (
                                                <td key={event.id} className="p-1">
                                                    <Zelle
                                                        person={person}
                                                        event={event}
                                                        answer={answerOf(person, event.id)}
                                                        hasComment={Boolean(commentOf(person, event.id))}
                                                        warnings={warningTextsForCell(planning, event.id, person.id, roleNames)}
                                                        assignedRoles={assignedRoles}
                                                        directRole={soleOwnRole}
                                                        disabled={isPending}
                                                        onOpen={() =>
                                                            soleOwnRole
                                                                ? toggleAssignment(event.id, person.id, soleOwnRole, false)
                                                                : setCellTarget({ eventId: event.id, personId: person.id })
                                                        }
                                                        onRemove={(role) => toggleAssignment(event.id, person.id, role, true)}
                                                    />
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
                                <DialogHeader className="pr-8">
                                    <DialogTitle>{personName(targetPerson)}</DialogTitle>
                                    <DialogDescription>
                                        {formatDateWithWeekday(targetEvent.startTime)}, {eventTitle(targetEvent)}: {answerOption(answerOf(targetPerson, targetEvent.id)).label}
                                    </DialogDescription>
                                </DialogHeader>
                                {commentOf(targetPerson, targetEvent.id) && (
                                    <p className="flex items-center gap-1 text-sm">
                                        <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
                                        {commentOf(targetPerson, targetEvent.id)}
                                    </p>
                                )}
                                {warningTextsForCell(planning, targetEvent.id, targetPerson.id, roleNames).map((warning) => (
                                    <p key={warning} className="flex items-center gap-1 text-sm text-warnung-foreground">
                                        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                                        {warning}
                                    </p>
                                ))}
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
            </PageContent>
        </>
    )
}
