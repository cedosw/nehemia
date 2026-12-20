import * as SecureStore from 'expo-secure-store'

export type StoredDevice = { deviceToken: string; firstName: string; lastName: string }

const storageKey = 'nehemia.boundDevice'

function isStoredDevice(value: unknown): value is StoredDevice {
    return (
        typeof value === 'object' &&
        value !== null &&
        'deviceToken' in value &&
        typeof value.deviceToken === 'string' &&
        'firstName' in value &&
        typeof value.firstName === 'string' &&
        'lastName' in value &&
        typeof value.lastName === 'string'
    )
}

export async function loadStoredDevice(): Promise<StoredDevice | undefined> {
    const json = await SecureStore.getItemAsync(storageKey)
    if (json === null) return undefined
    try {
        const parsed: unknown = JSON.parse(json)
        return isStoredDevice(parsed) ? parsed : undefined
    } catch {
        return undefined
    }
}

export function saveStoredDevice(device: StoredDevice) {
    return SecureStore.setItemAsync(storageKey, JSON.stringify(device))
}

export function deleteStoredDevice() {
    return SecureStore.deleteItemAsync(storageKey)
}
