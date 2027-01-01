import type { AvailabilityRequestModel, MinistryModel } from '@repo/api-client'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { ProgressBar } from '@repo/ui/components/ProgressBar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'
import { Button } from '@repo/ui/components/ui/button'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'

export type RequestWithProgress = {
    request: AvailabilityRequestModel
    progress?: { complete: number; total: number }
}

function byDeadline(first: RequestWithProgress, second: RequestWithProgress) {
    return first.request.deadline.localeCompare(second.request.deadline)
}

function Answers({ progress }: { progress: RequestWithProgress['progress'] }) {
    if (!progress) {
        return <span className="text-muted-foreground">Unbekannt</span>
    }
    return <ProgressBar value={progress.complete} max={progress.total} label={`${progress.complete} von ${progress.total} vollständig`} />
}

function RequestTable({ label, entries, ministries, isRunning = false }: { label: string; entries: RequestWithProgress[]; ministries: MinistryModel[]; isRunning?: boolean }) {
    const ministryName = (id: string) => ministries.find((ministry) => ministry.id === id)?.name ?? ''
    return (
        <Table aria-label={label} className="md:table-fixed">
            <TableHeader>
                <TableRow>
                    <TableHead className="md:w-44 lg:w-52 xl:w-80">Abfrage</TableHead>
                    <TableHead className="md:w-28 lg:w-36">Bereich</TableHead>
                    <TableHead className={isRunning ? 'md:w-36 lg:w-56' : undefined}>Frist</TableHead>
                    {isRunning && (
                        <>
                            <TableHead className="md:w-40 lg:w-68">Antworten</TableHead>
                            <TableHead>
                                <span className="sr-only">Bearbeiten</span>
                            </TableHead>
                        </>
                    )}
                </TableRow>
            </TableHeader>
            <TableBody>
                {entries.map(({ request, progress }) => (
                    <TableRow key={request.id}>
                        <TableRowName link={<Link href={`/abfragen/${request.id}`}>{request.title}</Link>} />
                        <TableCell>{ministryName(request.ministryId)}</TableCell>
                        <TableCell label="Frist" className="md:hyphens-manual">
                            {formatDateWithWeekday(request.deadline)}, {formatTime(request.deadline)}
                        </TableCell>
                        {isRunning && (
                            <>
                                <TableCell label={progress ? undefined : 'Antworten'} className="basis-full md:whitespace-nowrap">
                                    <Answers progress={progress} />
                                </TableCell>
                                <TableCell className="ml-auto md:text-right">
                                    <Button variant="ghost" nativeButton={false} render={<Link href={`/abfragen/${request.id}/bearbeiten`} />} aria-label={`${request.title} bearbeiten`}>
                                        Bearbeiten
                                    </Button>
                                </TableCell>
                            </>
                        )}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}

export function AvailabilityRequestList({ requests, ministries }: { requests: RequestWithProgress[]; ministries: MinistryModel[] }) {
    const running = requests.filter((entry) => !entry.request.closedAt).sort(byDeadline)
    const closed = requests.filter((entry) => entry.request.closedAt).sort((first, second) => byDeadline(second, first))
    return (
        <>
            <PageHeader
                title="Verfügbarkeitsabfragen"
                actions={
                    <Button nativeButton={false} render={<Link href="/abfragen/neu" />}>
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        Abfrage starten
                    </Button>
                }
            />
            <PageContent className="space-y-6">
                <section className="space-y-3">
                    <h2 className="text-xl">Laufend</h2>
                    {running.length === 0 ? <EmptyState>Keine laufenden Abfragen.</EmptyState> : <RequestTable label="Laufende Abfragen" entries={running} ministries={ministries} isRunning />}
                </section>
                <section className="space-y-3">
                    <h2 className="text-xl">Abgeschlossen</h2>
                    {closed.length === 0 ? <EmptyState>Keine abgeschlossenen Abfragen.</EmptyState> : <RequestTable label="Abgeschlossene Abfragen" entries={closed} ministries={ministries} />}
                </section>
            </PageContent>
        </>
    )
}
