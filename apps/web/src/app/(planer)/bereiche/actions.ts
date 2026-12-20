'use server'

import {
    createArea,
    createRole,
    deleteArea,
    deleteRole,
    updateArea,
    updateRole,
    type AreaModel,
    type RoleModel,
} from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; message: string }

type ClientResult<T> = Parameters<typeof callApi<T>>[0]

async function perform<T>(request: ClientResult<T>): Promise<ActionResult<T>> {
    const outcome = await callApi(request)
    if (outcome.ok) {
        return { ok: true, data: outcome.data }
    }
    return { ok: false, message: errorMessageFor(outcome.failure.code) }
}

export async function createAreaAction(name: string): Promise<ActionResult<AreaModel>> {
    return perform(createArea({ ...(await apiOptions()), body: { name } }))
}

export async function renameAreaAction(id: string, name: string): Promise<ActionResult<AreaModel>> {
    return perform(updateArea({ ...(await apiOptions()), path: { id }, body: { name } }))
}

export async function deleteAreaAction(id: string): Promise<ActionResult> {
    const result = await perform(deleteArea({ ...(await apiOptions()), path: { id } }))
    return result.ok ? { ok: true, data: undefined } : result
}

export async function createRoleAction(areaId: string, name: string): Promise<ActionResult<RoleModel>> {
    return perform(createRole({ ...(await apiOptions()), path: { id: areaId }, body: { name } }))
}

export async function updateRoleAction(
    areaId: string,
    roleId: string,
    changes: { name: string; mandatory: boolean },
): Promise<ActionResult<RoleModel>> {
    return perform(updateRole({ ...(await apiOptions()), path: { id: areaId, roleId }, body: changes }))
}

export async function deleteRoleAction(areaId: string, roleId: string): Promise<ActionResult> {
    const result = await perform(deleteRole({ ...(await apiOptions()), path: { id: areaId, roleId } }))
    return result.ok ? { ok: true, data: undefined } : result
}
