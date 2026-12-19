import type { NextRequest } from 'next/server'
import { signIn } from '@/auth'
import { signInRequestFrom } from '@/auth/signInRequest'

export async function GET(request: NextRequest) {
    const { redirectTo, authorizationParams } = signInRequestFrom(request.nextUrl.searchParams)
    await signIn('keycloak', { redirectTo }, authorizationParams)
}
