import type { EventModel, PersonModel } from '@repo/api-client'

function dateOf(event: EventModel) {
    return event.startTime.slice(0, 10)
}

export type RecipientCounts = { withEmail: number; withoutChannel: number }

export function upcomingEvents(events: EventModel[], today: string, alwaysIncluded: string[] = []) {
    return events
        .filter((event) => dateOf(event) >= today || alwaysIncluded.includes(event.id))
        .sort((first, second) => first.startTime.localeCompare(second.startTime))
}

export function eventIdsInPeriod(events: EventModel[], from: string, to: string) {
    if (from === '' || to === '') {
        return []
    }
    return events.filter((event) => dateOf(event) >= from && dateOf(event) <= to).map((event) => event.id)
}

export function countRecipients(persons: PersonModel[], ministryId: string): RecipientCounts {
    const workers = persons.filter((person) => person.status === 'ACTIVE' && person.roles.some((role) => role.ministry.id === ministryId))
    const withEmail = workers.filter((person) => person.emailAddresses.length > 0).length
    return { withEmail, withoutChannel: workers.length - withEmail }
}

export function recipientsQuestion({ withEmail, withoutChannel }: RecipientCounts) {
    const emailText = withEmail === 1 ? 'Es bekommt 1 Person eine E-Mail' : `Es bekommen ${withEmail} Personen eine E-Mail`
    const channelText = withoutChannel === 1 ? 'hat keinen Kanal' : 'haben keinen Kanal'
    return `${emailText}, ${withoutChannel} ${channelText}.`
}
