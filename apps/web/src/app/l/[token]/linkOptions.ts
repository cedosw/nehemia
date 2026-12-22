import { apiBaseUrl } from '@/auth/config'

export function linkOptions(token: string) {
    return { baseUrl: apiBaseUrl(), auth: token }
}
