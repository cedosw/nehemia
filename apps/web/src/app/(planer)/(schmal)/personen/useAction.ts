import { useState, useTransition } from 'react'
import type { ActionResult } from '@/api/actionResult'

export function useAction() {
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const run = <T>(request: () => Promise<ActionResult<T>>, onSuccess: (data: T) => void, onFailure?: (code: string | undefined) => void) =>
        startTransition(async () => {
            const result = await request()
            if (result.ok) {
                setErrorMessage(undefined)
                onSuccess(result.data)
            } else {
                setErrorMessage(result.message)
                onFailure?.(result.code)
            }
        })

    return { errorMessage, setErrorMessage, isPending, run }
}
