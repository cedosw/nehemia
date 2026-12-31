import type { EventTypeModel } from '@repo/api-client'
import type { EventColor } from '@repo/ui/lib/eventColor'

type ColorKey = EventTypeModel['color']

export const eventTypeColors: Record<ColorKey, { label: string; color: EventColor }> = {
    SALBEI: { label: 'Salbei', color: 'salbei' },
    HIMMEL: { label: 'Himmel', color: 'himmel' },
    TON: { label: 'Ton', color: 'ton' },
    HONIG: { label: 'Honig', color: 'honig' },
    FLIEDER: { label: 'Flieder', color: 'flieder' },
    ROSE: { label: 'Rose', color: 'rose' },
    LAGUNE: { label: 'Lagune', color: 'lagune' },
    STEIN: { label: 'Stein', color: 'stein' },
}
