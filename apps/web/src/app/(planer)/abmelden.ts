'use server'

import { signOut } from '@/auth'

export async function abmelden() {
    await signOut({ redirectTo: '/' })
}
