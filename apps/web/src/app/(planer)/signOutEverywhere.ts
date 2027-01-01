'use server'

import { signOut } from '@/auth'

export async function signOutEverywhere() {
    await signOut({ redirectTo: '/' })
}
