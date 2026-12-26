import type { AvailabilityRequestModel, MinistryModel } from '@repo/api-client'
import Link from 'next/link'
import { Button } from '@repo/ui/components/ui/button'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export type RequestWithProgress = {
    request: AvailabilityRequestModel
    progress?: { complete: number; total: number }
}

function byDeadline(first: RequestWithProgress, second: RequestWithProgress) {
    return first.request.deadline.localeCompare(second.request.deadline)
}

function RequestRow({ entry, ministryName }: { entry: RequestWithProgress; ministryName: string }) {
    const { request, progress } = entry
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <Link href={`/abfragen/${request.id}`} className="min-w-48 font-medium text-primary underline-offset-4 hover:underline">
                {request.title}
            </Link>
            <span className="min-w-28 text-sm text-muted-foreground">{ministryName}</span>
            <span className="text-sm text-muted-foreground">
                Frist {formatDateWithWeekday(request.deadline)}, {formatTime(request.deadline)}
            </span>
            {progress && (
                <span className="text-sm">
                    {progress.complete} von {progress.total} vollständig
                </span>
            )}
            {!request.closedAt && (
                <Button className="ml-auto" variant="ghost" nativeButton={false} render={<Link href={`/abfragen/${request.id}/bearbeiten`} />} aria-label={`${request.title} bearbeiten`}>
                    Bearbeiten
                </Button>
            )}
        </li>
    )
}

function RequestList({ label, entries, ministries }: { label: string; entries: RequestWithProgress[]; ministries: MinistryModel[] }) {
    const ministryName = (id: string) => ministries.find((ministry) => ministry.id === id)?.name ?? ''
    return (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card px-4" aria-label={label}>
            {entries.map((entry) => (
                <RequestRow key={entry.request.id} entry={entry} ministryName={ministryName(entry.request.ministryId)} />
            ))}
        </ul>
    )
}

export function Abfrageliste({ requests, ministries }: { requests: RequestWithProgress[]; ministries: MinistryModel[] }) {
    const running = requests.filter((entry) => !entry.request.closedAt).sort(byDeadline)
    const closed = requests.filter((entry) => entry.request.closedAt).sort((first, second) => byDeadline(second, first))
    return (
        <>
            <PageHeader
                title="Verfügbarkeitsabfragen"
                actions={
                    <Button nativeButton={false} render={<Link href="/abfragen/neu" />}>
                        Abfrage starten
                    </Button>
                }
            />
            <PageContent className="space-y-6">
                <section className="space-y-2">
                    <h2 className="text-xl">Laufend</h2>
                    {running.length === 0 ? <p className="text-muted-foreground">Keine laufenden Abfragen.</p> : <RequestList label="Laufende Abfragen" entries={running} ministries={ministries} />}
                </section>
                <section className="space-y-2">
                    <h2 className="text-xl">Abgeschlossen</h2>
                    {closed.length === 0 ? <p className="text-muted-foreground">Keine abgeschlossenen Abfragen.</p> : <RequestList label="Abgeschlossene Abfragen" entries={closed} ministries={ministries} />}
                </section>
            </PageContent>
        </>
    )
}
