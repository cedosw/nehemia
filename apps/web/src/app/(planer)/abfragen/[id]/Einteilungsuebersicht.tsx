'use client'

import type { RoleModel } from '@repo/api-client'
import { Check, MessageSquare, TriangleAlert } from 'lucide-react'
import { useRef, useState, useTransition } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import {
    MatrixCell,
    MatrixColumnButton,
    MatrixColumnHead,
    MatrixCorner,
    MatrixHeadRow,
    MatrixRow,
    MatrixRowName,
    MatrixSummaryCell,
    MatrixSummaryHead,
    MatrixTable,
} from '@repo/ui/components/MatrixTable'
import { Notice } from '@repo/ui/components/Notice'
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
import { useFocusAfterConfirm } from '@repo/ui/hooks/useFocusAfterConfirm'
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
import { pauseText } from '@/lib/pauseText'
import type { ActionResult } from '@/api/actionResult'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { cn } from '@repo/ui/lib/utils'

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
    const pageHeading = useRef<HTMLHeadingElement>(null)
    const { markConfirmed, focusProps } = useFocusAfterConfirm(pageHeading)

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
                titleRef={pageHeading}
                title={planning.request.title}
                backLink={backLinkTo(overviewPages.abfragen)}
                subtitle={
                    <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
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
                            <AlertDialog>
                                <AlertDialogTrigger render={<Button type="button" disabled={isPending} />}>Abfrage abschließen</AlertDialogTrigger>
                                <AlertDialogContent {...focusProps}>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Abfrage abschließen?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Die Verfügbarkeiten werden eingefroren und die Abfrage verschwindet bei den Mitarbeitern. Diensteinteilungen bleiben änderbar.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                                        <AlertDialogAction
                                            disabled={isPending}
                                            onClick={() => {
                                                markConfirmed()
                                                apply(() => closeRequestAction(planning.request.id))
                                            }}
                                        >
                                            Abfrage abschließen
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <Button type="button" variant="outline" disabled={isPending || openCount === 0} onClick={remind}>
                                Jetzt erinnern ({openCount} offen)
                            </Button>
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
                    <Notice variant="fehler">{errorMessage}</Notice>
                )}
                {reminderResult && !isClosed && (
                    <Notice role="status">{reminderResult}</Notice>
                )}
                {isClosed && (
                    <Notice>Abgeschlossen. Verfügbarkeiten sind eingefroren, Diensteinteilungen bleiben änderbar. Spätere Absagen laufen über Worshiptools.</Notice>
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
                <MatrixTable aria-label="Einteilung">
                    <thead>
                        <MatrixHeadRow>
                            <MatrixCorner>Mitarbeiter</MatrixCorner>
                            {events.map((event) => {
                                const missingRoleIds = unfilledMandatoryRoleIds(planning, event.id)
                                return (
                                    <MatrixColumnHead key={event.id}>
                                        <MatrixColumnButton onClick={() => setFocusedEventId(event.id)}>
                                            <span className="font-semibold">{formatDateWithWeekday(event.startTime)}</span>
                                            <span className="max-w-full text-xs font-normal text-muted-foreground wrap-anywhere">{eventTitle(event)}</span>
                                            {missingRoleIds.length > 0 ? (
                                                <Chip variant="warnung" size="sm">
                                                    <TriangleAlert aria-hidden="true" />
                                                    ohne {missingRoleIds.map((roleId) => roleNames.get(roleId)).join(', ')}
                                                </Chip>
                                            ) : (
                                                <Chip variant="erfolg" size="sm">
                                                    <Check aria-hidden="true" />
                                                    besetzt
                                                </Chip>
                                            )}
                                        </MatrixColumnButton>
                                    </MatrixColumnHead>
                                )
                            })}
                            <MatrixSummaryHead>Einsätze</MatrixSummaryHead>
                        </MatrixHeadRow>
                    </thead>
                    <tbody>
                        {persons.map((person) => {
                            const channel = channelSigns[person.channel]
                            const pause = person.pause && pauseText(person.pause)
                            const ownRoleIds = [...ownRoleIdsOf(ownRoleIdsByPerson, person.id)]
                            return (
                                <MatrixRow key={person.id}>
                                    <MatrixRowName>
                                        <div className="flex gap-2">
                                            <span className="pt-0.5 text-primary" title={channel.explanation} aria-label={channel.explanation}>
                                                <channel.Icon className="size-4" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-semibold">{personName(person)}</div>
                                                <div className="max-w-56 truncate text-xs text-muted-foreground">
                                                    {ownRoleIds
                                                        .map((roleId) => roleNames.get(roleId))
                                                        .filter(Boolean)
                                                        .join(', ')}
                                                </div>
                                                <div className={cn('max-w-56 text-xs', isMissingAnswer(person) ? 'font-medium text-akzent' : 'text-muted-foreground')}>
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
                                        </div>
                                    </MatrixRowName>
                                    {events.map((event) => {
                                        const assignedRoles = assignedRoleIds(planning, event.id, person.id).flatMap((roleId) => {
                                            const role = roles.find((candidate) => candidate.id === roleId)
                                            return role ? [{ role, abbreviation: abbreviations.get(roleId) ?? role.name }] : []
                                        })
                                        const soleOwnRole = ownRoleIds.length === 1 && assignedRoles.length === 0 ? roles.find((candidate) => candidate.id === ownRoleIds[0]) : undefined
                                        return (
                                            <MatrixCell key={event.id}>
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
                                                        soleOwnRole ? toggleAssignment(event.id, person.id, soleOwnRole, false) : setCellTarget({ eventId: event.id, personId: person.id })
                                                    }
                                                    onRemove={(role) => toggleAssignment(event.id, person.id, role, true)}
                                                />
                                            </MatrixCell>
                                        )
                                    })}
                                    <MatrixSummaryCell>{person.assignmentCount}</MatrixSummaryCell>
                                </MatrixRow>
                            )
                        })}
                    </tbody>
                </MatrixTable>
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
                                    <Chip key={warning} variant="warnung" className="justify-self-start">
                                        <TriangleAlert aria-hidden="true" />
                                        {warning}
                                    </Chip>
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
