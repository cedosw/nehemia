import { installFakeApi, resetFakeApi } from './fakeApi'
import { resetFakeNotifications } from './fakeNotifications'

jest.mock('expo-notifications', () => jest.requireActual<typeof import('./fakeNotifications')>('./fakeNotifications').fakeNotificationsModule())

jest.mock('expo-secure-store', () => {
    const store = new Map<string, string>()
    return {
        getItemAsync: async (key: string) => store.get(key) ?? null,
        setItemAsync: async (key: string, value: string) => {
            store.set(key, value)
        },
        deleteItemAsync: async (key: string) => {
            store.delete(key)
        },
        __reset: () => store.clear(),
    }
})

beforeAll(installFakeApi)
afterEach(() => {
    resetFakeApi()
    jest.requireMock('expo-secure-store').__reset()
    resetFakeNotifications()
})
