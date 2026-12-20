import { apiBaseUrl } from '@/auth/config'

// api/openapi.json definiert das Sicherheitsschema „link“ nicht, deshalb setzt der generierte Client für /me/* kein Bearer-Token.
export function linkOptions(token: string) {
    return { baseUrl: apiBaseUrl(), headers: { Authorization: `Bearer ${token}` } }
}
