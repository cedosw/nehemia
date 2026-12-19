import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { apiBaseUrl } from '@/auth/config'

export async function apiOptions() {
    const session = await auth()
    if (!session?.accessToken || session.error) {
        redirect('/anmelden')
    }
    return { baseUrl: apiBaseUrl(), auth: session.accessToken }
}
