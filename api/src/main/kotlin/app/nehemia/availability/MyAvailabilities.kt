package app.nehemia.availability

import io.ktor.resources.Resource
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
@Resource("/me/availabilities/{eventId}")
class MyAvailabilities(val eventId: Uuid)
