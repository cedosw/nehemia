import type { EventTypeModel } from '@repo/api-client'
import { SlidersHorizontal } from 'lucide-react'
import Link from 'next/link'
import { ColorCheckbox } from '@repo/ui/components/ColorCheckbox'
import { buttonVariants } from '@repo/ui/components/ui/button'

export function Artenfilter({
    eventTypes,
    hiddenTypeIds,
    mayManageEventTypes,
    onTypeShownChange,
}: {
    eventTypes: EventTypeModel[]
    hiddenTypeIds: string[]
    mayManageEventTypes: boolean
    onTypeShownChange: (typeId: string, isShown: boolean) => void
}) {
    return (
        <section aria-label="Arten">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Arten</h2>
                {mayManageEventTypes && (
                    <Link href="/veranstaltungsarten" aria-label="Veranstaltungsarten verwalten" className={buttonVariants({ variant: 'ghost', className: 'px-3 text-primary' })}>
                        <SlidersHorizontal aria-hidden="true" />
                        Verwalten
                    </Link>
                )}
            </div>
            <ul>
                {eventTypes.map((type) => (
                    <li key={type.id}>
                        <ColorCheckbox
                            label={type.name}
                            color={type.color}
                            checked={!hiddenTypeIds.includes(type.id)}
                            onCheckedChange={(isShown) => onTypeShownChange(type.id, isShown)}
                        />
                    </li>
                ))}
            </ul>
        </section>
    )
}
