import type { PersonModel } from '@repo/api-client'

export type PersonFormValues = {
    firstName: string
    lastName: string
    isMember: boolean
    birthdate: string
    emailAddresses: string
    phoneNumbers: string
    roleIds: string[]
}

function linesOf(text: string) {
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '')
}

export function toPersonBody(values: PersonFormValues, existing?: PersonModel) {
    return {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        isMember: values.isMember,
        birthdate: values.birthdate === '' ? null : values.birthdate,
        emailAddresses: linesOf(values.emailAddresses),
        phoneNumbers: linesOf(values.phoneNumbers),
        gender: existing?.gender,
        title: existing?.title,
        attributes: existing?.attributes,
        address: existing?.address && {
            street: existing.address.street,
            streetNo: existing.address.streetNo,
            zipCode: existing.address.zipCode,
            city: existing.address.city,
            countryCode: existing.address.countryCode,
        },
    }
}

export function initialPersonValues(person: PersonModel | undefined): PersonFormValues {
    return {
        firstName: person?.firstName ?? '',
        lastName: person?.lastName ?? '',
        isMember: person?.isMember ?? false,
        birthdate: person?.birthdate ?? '',
        emailAddresses: person?.emailAddresses.join('\n') ?? '',
        phoneNumbers: person?.phoneNumbers.join('\n') ?? '',
        roleIds: person?.roles.map((role) => role.id) ?? [],
    }
}

export function fullName(person: Pick<PersonModel, 'firstName' | 'lastName'>) {
    return `${person.firstName} ${person.lastName}`
}

export function rolesByMinistry(person: PersonModel) {
    const rolesOfMinistry = new Map<string, string[]>()
    for (const role of person.roles) {
        rolesOfMinistry.set(role.ministry.name, [...(rolesOfMinistry.get(role.ministry.name) ?? []), role.name])
    }
    return [...rolesOfMinistry]
}

export function rolesByMinistryText(person: PersonModel) {
    return rolesByMinistry(person)
        .map(([ministry, roles]) => `${ministry}: ${roles.join(', ')}`)
        .join(' · ')
}
