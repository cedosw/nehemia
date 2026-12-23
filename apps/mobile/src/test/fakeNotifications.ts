type Permission = { granted: boolean; canAskAgain: boolean }
type Response = { notification: { request: { identifier: string; content: { data: Record<string, unknown> } } } }

const granted: Permission = { granted: true, canAskAgain: true }
export const notAskedYet: Permission = { granted: false, canAskAgain: true }
export const denied: Permission = { granted: false, canAskAgain: false }

let permission = granted
let answerToPrompt = granted
let lastResponse: Response | null = null
const responseListeners = new Set<(response: Response | null) => void>()

export function setPermission(current: Permission, afterPrompt: Permission = granted) {
    permission = current
    answerToPrompt = afterPrompt
}

export function tapNotification(data: Record<string, unknown>) {
    lastResponse = { notification: { request: { identifier: `notification-${Math.random()}`, content: { data } } } }
    responseListeners.forEach((listener) => listener(lastResponse))
}

export function resetFakeNotifications() {
    setPermission(granted)
    lastResponse = null
    responseListeners.clear()
}

export function fakeNotificationsModule() {
    const { useEffect, useState } = jest.requireActual<typeof import('react')>('react')
    return {
        AndroidImportance: { HIGH: 6 },
        setNotificationHandler: jest.fn(),
        setNotificationChannelAsync: jest.fn(async () => null),
        getPermissionsAsync: jest.fn(async () => permission),
        requestPermissionsAsync: jest.fn(async () => {
            permission = answerToPrompt
            return permission
        }),
        getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[anna]' })),
        clearLastNotificationResponse: jest.fn(() => {
            lastResponse = null
            responseListeners.forEach((listener) => listener(null))
        }),
        useLastNotificationResponse: () => {
            const [response, setResponse] = useState(lastResponse)
            useEffect(() => {
                responseListeners.add(setResponse)
                setResponse(lastResponse)
                return () => {
                    responseListeners.delete(setResponse)
                }
            }, [])
            return response
        },
    }
}
