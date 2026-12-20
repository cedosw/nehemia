'use server'

import { createMinistry, createRole, deleteMinistry, deleteRole, updateMinistry, updateRole, type MinistryModel, type RoleModel } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; message: string }

type ClientResult<T> = Parameters<typeof callApi<T>>[0]

async function toActionResult<T>(request: ClientResult<T>): Promise<ActionResult<T>> {
    const outcome = await callApi(request)
    if (outcome.ok) {
        return { ok: true, data: outcome.data }
    }
    return { ok: false, message: errorMessageFor(outcome.failure.code) }
}

function withoutData(result: ActionResult<unknown>): ActionResult {
    return result.ok ? { ok: true, data: undefined } : result
}

export async function createMinistryAction(name: string): Promise<ActionResult<MinistryModel>> {
    return toActionResult(createMinistry({ ...(await apiOptions()), body: { name } }))
}

export async function renameMinistryAction(id: string, name: string): Promise<ActionResult<MinistryModel>> {
    return toActionResult(updateMinistry({ ...(await apiOptions()), path: { id }, body: { name } }))
}

export async function deleteMinistryAction(id: string): Promise<ActionResult> {
    return withoutData(await toActionResult(deleteMinistry({ ...(await apiOptions()), path: { id } })))
}

export async function createRoleAction(ministryId: string, name: string): Promise<ActionResult<RoleModel>> {
    return toActionResult(createRole({ ...(await apiOptions()), path: { id: ministryId }, body: { name } }))
}

export async function updateRoleAction(ministryId: string, roleId: string, changes: { name: string; mandatory: boolean }): Promise<ActionResult<RoleModel>> {
    return toActionResult(updateRole({ ...(await apiOptions()), path: { id: ministryId, roleId }, body: changes }))
}

export async function deleteRoleAction(ministryId: string, roleId: string): Promise<ActionResult> {
    return withoutData(await toActionResult(deleteRole({ ...(await apiOptions()), path: { id: ministryId, roleId } })))
}
