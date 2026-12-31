import type { Dispatch, SetStateAction } from 'react'

export type CalendarNotice = { text?: string; error?: string; undo?: () => void }

export type SetCalendarNotice = Dispatch<SetStateAction<CalendarNotice | undefined>>
