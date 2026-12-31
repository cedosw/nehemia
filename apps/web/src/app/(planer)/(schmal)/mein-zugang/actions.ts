'use server'

import { createCalendarSubscription, type CalendarSubscriptionModel } from '@repo/api-client'
import { toActionResult, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'

export async function createCalendarSubscriptionAction(): Promise<ActionResult<CalendarSubscriptionModel>> {
    return toActionResult(createCalendarSubscription(await apiOptions()))
}
