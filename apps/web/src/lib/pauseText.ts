import { formatDateWithWeekday } from '@/lib/formatDate'

export function pauseText(pause: { until?: string | null }) {
    return pause.until ? `pausiert bis ${formatDateWithWeekday(`${pause.until}T00:00`)}` : 'pausiert'
}
