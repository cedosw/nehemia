package app.nehemia.event

import kotlinx.serialization.Serializable

@Serializable
data class EventSeriesModel(val created: List<EventModel>, val skipped: List<EventModel>)
