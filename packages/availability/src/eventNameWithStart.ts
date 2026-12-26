import { formatDateWithWeekday, formatTime } from './formatDate'

export function eventNameWithStart(title: string, startTime: string) {
    return `${title}, ${formatDateWithWeekday(startTime)}, ${formatTime(startTime)}`
}
