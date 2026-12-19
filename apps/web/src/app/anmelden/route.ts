import type { NextRequest } from 'next/server'
import { signIn } from '@/auth'
import { safeRedirectTarget } from '@/auth/redirectTarget'

export async function GET(request: NextRequest) {
    const redirectTo = safeRedirectTarget(request.nextUrl.searchParams.get('callbackUrl'))
    await signIn('keycloak', { redirectTo })
}
