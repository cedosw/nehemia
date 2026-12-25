'use server'

import { revalidatePath } from 'next/cache'
import {
    createAccountAccess,
    createPerson,
    createPersonalLink,
    pausePerson,
    replacePersonPermissions,
    replacePersonRoles,
    replaceTemporaryPassword,
    resumePerson,
    revokePersonDevice,
    revokePersonalLink,
    sendPersonalLink,
    updatePerson,
    updateUser,
    type AccountAccessPasswordModel,
    type PersonalLinkModel,
    type PersonModel,
    type PersonPermissionsModel,
    type PersonPermissionsRequest,
    type UserModel,
} from '@repo/api-client'
import { toActionResult, withoutData, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'
import { toPersonBody, type PersonFormValues } from './personInput'

async function saveRoles(person: PersonModel, roleIds: string[]): Promise<ActionResult<PersonModel>> {
    const rolesResult = await toActionResult(replacePersonRoles({ ...(await apiOptions()), path: { id: person.id }, body: { roleIds } }))
    return rolesResult.ok ? { ok: true, data: person } : rolesResult
}

export async function createPersonAction(values: PersonFormValues): Promise<ActionResult<PersonModel>> {
    const created = await toActionResult(createPerson({ ...(await apiOptions()), body: toPersonBody(values) }))
    return created.ok ? saveRoles(created.data, values.roleIds) : created
}

export async function updatePersonAction(person: PersonModel, values: PersonFormValues): Promise<ActionResult<PersonModel>> {
    const updated = await toActionResult(updatePerson({ ...(await apiOptions()), path: { id: person.id }, body: toPersonBody(values, person) }))
    return updated.ok ? saveRoles(updated.data, values.roleIds) : updated
}

export async function pausePersonAction(id: string, until: string): Promise<ActionResult<PersonModel>> {
    return toActionResult(pausePerson({ ...(await apiOptions()), path: { id }, body: { until: until === '' ? null : until } }))
}

export async function resumePersonAction(id: string): Promise<ActionResult<PersonModel>> {
    return toActionResult(resumePerson({ ...(await apiOptions()), path: { id } }))
}

export async function createPersonalLinkAction(personId: string, signOutDevices: boolean): Promise<ActionResult<PersonalLinkModel>> {
    const created = await toActionResult(createPersonalLink({ ...(await apiOptions()), path: { personId }, query: signOutDevices ? { signOutDevices: 'true' } : undefined }))
    if (created.ok) {
        revalidatePath(`/personen/${personId}`)
    }
    return created
}

export async function revokePersonDeviceAction(personId: string, deviceId: string): Promise<ActionResult> {
    const revoked = withoutData(await toActionResult(revokePersonDevice({ ...(await apiOptions()), path: { personId, deviceId } })))
    if (revoked.ok) {
        revalidatePath('/personen')
    }
    return revoked
}

export async function revokePersonalLinkAction(personId: string): Promise<ActionResult> {
    return withoutData(await toActionResult(revokePersonalLink({ ...(await apiOptions()), path: { personId } })))
}

export async function sendPersonalLinkAction(personId: string): Promise<ActionResult> {
    const sent = await toActionResult(sendPersonalLink({ ...(await apiOptions()), path: { personId } }))
    if (sent.ok && sent.data.result !== 'SENT') {
        return { ok: false, message: 'Die E-Mail ließ sich nicht verschicken.' }
    }
    return withoutData(sent)
}

export async function changeUserStatusAction(user: UserModel, status: UserModel['status']): Promise<ActionResult<UserModel>> {
    const changed = await toActionResult(updateUser({ ...(await apiOptions()), path: { id: user.id }, body: { personId: user.personId, email: user.email, status } }))
    if (changed.ok) {
        revalidatePath(`/personen/${user.personId}`)
    }
    return changed
}

export async function replacePersonPermissionsAction(personId: string, permissions: PersonPermissionsRequest): Promise<ActionResult<PersonPermissionsModel>> {
    return toActionResult(replacePersonPermissions({ ...(await apiOptions()), path: { personId }, body: permissions }))
}

// Ohne revalidatePath: Ein neu gerenderter Abschnitt könnte das nur einmal sichtbare Passwort verwerfen.
export async function createAccountAccessAction(personId: string): Promise<ActionResult<AccountAccessPasswordModel>> {
    return toActionResult(createAccountAccess({ ...(await apiOptions()), path: { personId } }))
}

export async function replaceTemporaryPasswordAction(personId: string): Promise<ActionResult<AccountAccessPasswordModel>> {
    return toActionResult(replaceTemporaryPassword({ ...(await apiOptions()), path: { personId } }))
}
