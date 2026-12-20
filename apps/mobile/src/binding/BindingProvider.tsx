import * as Device from 'expo-device'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import type { MeModel } from '@repo/api-client'
import { bindThisDevice, fetchMe, isDeviceRevoked, signOutThisDevice } from '@/api/deviceApi'
import { messageFor } from '@/api/errorMessages'
import { deleteStoredDevice, loadStoredDevice, saveStoredDevice, type StoredDevice } from '@/binding/storedDevice'

export type BindingState = { status: 'loading' } | { status: 'unbound'; notice?: string } | { status: 'bound'; device: StoredDevice }

export type Outcome = { ok: true } | { ok: false; message: string }
export type LinkLookup = { ok: true; person: MeModel } | { ok: false; message: string }

type Binding = {
    state: BindingState
    lookUpLink: (linkToken: string) => Promise<LinkLookup>
    bindLink: (linkToken: string, person: MeModel) => Promise<Outcome>
    signOut: () => Promise<Outcome>
}

export const deviceRevokedNotice = 'Dieses Gerät ist nicht mehr angemeldet. Öffne deinen persönlichen Link noch einmal oder frag den Planer.'

const BindingContext = createContext<Binding | undefined>(undefined)

function thisDeviceName() {
    return Device.deviceName ?? Device.modelName ?? Platform.OS
}

export function BindingProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<BindingState>({ status: 'loading' })
    const device = state.status === 'bound' ? state.device : undefined
    const deviceRef = useRef(device)
    useEffect(() => {
        deviceRef.current = device
    }, [device])

    const dropRevokedDevice = useCallback(async () => {
        await deleteStoredDevice()
        setState({ status: 'unbound', notice: deviceRevokedNotice })
    }, [])

    const verifyDevice = useCallback(
        async (current: StoredDevice) => {
            const outcome = await fetchMe(current.deviceToken)
            if (outcome.ok) {
                const { firstName, lastName } = outcome.data
                if (firstName !== current.firstName || lastName !== current.lastName) {
                    const updated = { ...current, firstName, lastName }
                    await saveStoredDevice(updated)
                    setState({ status: 'bound', device: updated })
                }
            } else if (isDeviceRevoked(outcome.failure)) {
                await dropRevokedDevice()
            }
        },
        [dropRevokedDevice]
    )

    useEffect(() => {
        let isCancelled = false
        void (async () => {
            const stored = await loadStoredDevice()
            if (isCancelled) return
            if (stored === undefined) {
                setState({ status: 'unbound' })
                return
            }
            setState({ status: 'bound', device: stored })
            await verifyDevice(stored)
        })()
        return () => {
            isCancelled = true
        }
    }, [verifyDevice])

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (appState) => {
            if (appState === 'active' && deviceRef.current !== undefined) {
                void verifyDevice(deviceRef.current)
            }
        })
        return () => subscription.remove()
    }, [verifyDevice])

    const lookUpLink = useCallback(async (linkToken: string): Promise<LinkLookup> => {
        const outcome = await fetchMe(linkToken)
        return outcome.ok ? { ok: true, person: outcome.data } : { ok: false, message: messageFor(outcome.failure) }
    }, [])

    const bindLink = useCallback(async (linkToken: string, person: MeModel): Promise<Outcome> => {
        const previous = deviceRef.current
        if (previous !== undefined) {
            const signedOut = await signOutThisDevice(previous.deviceToken)
            if (!signedOut.ok && !isDeviceRevoked(signedOut.failure)) {
                return { ok: false, message: messageFor(signedOut.failure) }
            }
        }
        const bound = await bindThisDevice(linkToken, thisDeviceName())
        if (!bound.ok) {
            if (previous !== undefined) {
                await deleteStoredDevice()
                setState({ status: 'unbound' })
            }
            return { ok: false, message: messageFor(bound.failure) }
        }
        const newDevice = { deviceToken: bound.data.deviceToken, firstName: person.firstName, lastName: person.lastName }
        await saveStoredDevice(newDevice)
        setState({ status: 'bound', device: newDevice })
        return { ok: true }
    }, [])

    const signOut = useCallback(async (): Promise<Outcome> => {
        const current = deviceRef.current
        if (current === undefined) return { ok: true }
        const outcome = await signOutThisDevice(current.deviceToken)
        if (!outcome.ok && !isDeviceRevoked(outcome.failure)) {
            return { ok: false, message: messageFor(outcome.failure) }
        }
        await deleteStoredDevice()
        setState({ status: 'unbound' })
        return { ok: true }
    }, [])

    const value = useMemo(() => ({ state, lookUpLink, bindLink, signOut }), [state, lookUpLink, bindLink, signOut])
    return <BindingContext.Provider value={value}>{children}</BindingContext.Provider>
}

export function useBinding() {
    const binding = useContext(BindingContext)
    if (binding === undefined) {
        throw new Error('useBinding braucht einen BindingProvider.')
    }
    return binding
}
