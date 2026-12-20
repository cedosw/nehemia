import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiOutcome } from '@/api/deviceApi'
import { messageFor } from '@/api/errorMessages'

const commentSaveDelayMs = 600

export type SaveStatus = { state: 'saving' } | { state: 'failed'; message: string; canRetry: boolean; retry: () => void }

export function useAutosave() {
    const [statuses, setStatuses] = useState<Record<string, SaveStatus | undefined>>({})
    const queues = useRef(new Map<string, Promise<unknown>>())
    const versions = useRef(new Map<string, number>())
    const pendingComments = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; saveNow: () => void }>())
    const isMounted = useRef(true)

    useEffect(() => {
        isMounted.current = true
        const pending = pendingComments.current
        return () => {
            ;[...pending.values()].forEach((entry) => entry.saveNow())
            isMounted.current = false
        }
    }, [])

    const setStatus = useCallback((key: string, status: SaveStatus | undefined) => {
        if (isMounted.current) setStatuses((current) => ({ ...current, [key]: status }))
    }, [])

    const save = useCallback(
        (key: string, send: () => Promise<ApiOutcome<unknown>>) => {
            const attempt = () => {
                const version = (versions.current.get(key) ?? 0) + 1
                versions.current.set(key, version)
                const setStatusIfLatest = (status: SaveStatus | undefined) => {
                    if (versions.current.get(key) === version) setStatus(key, status)
                }
                setStatus(key, { state: 'saving' })
                const previous = queues.current.get(key) ?? Promise.resolve()
                queues.current.set(
                    key,
                    previous
                        .then(send)
                        .then((outcome) =>
                            setStatusIfLatest(
                                outcome.ok
                                    ? undefined
                                    : { state: 'failed', message: messageFor(outcome.failure), canRetry: outcome.failure.code !== 'ABFRAGE_ABGESCHLOSSEN', retry: attempt }
                            )
                        )
                )
            }
            attempt()
        },
        [setStatus]
    )

    const cancelPendingComment = useCallback((key: string) => {
        clearTimeout(pendingComments.current.get(key)?.timer)
        pendingComments.current.delete(key)
    }, [])

    const saveCommentLater = useCallback(
        (key: string, saveNow: () => void) => {
            cancelPendingComment(key)
            const saveOnce = () => {
                cancelPendingComment(key)
                saveNow()
            }
            pendingComments.current.set(key, { timer: setTimeout(saveOnce, commentSaveDelayMs), saveNow: saveOnce })
        },
        [cancelPendingComment]
    )

    return { statuses, save, saveCommentLater, cancelPendingComment }
}
