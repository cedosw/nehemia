import type { EventTypeModel } from '@repo/api-client'

export const eventTypeColorLabels: Record<EventTypeModel['color'], string> = {
    SALBEI: 'Salbei',
    HIMMEL: 'Himmel',
    TON: 'Ton',
    HONIG: 'Honig',
    FLIEDER: 'Flieder',
    ROSE: 'Rose',
    LAGUNE: 'Lagune',
    STEIN: 'Stein',
}

export const maxEventTypeNameLength = 50
