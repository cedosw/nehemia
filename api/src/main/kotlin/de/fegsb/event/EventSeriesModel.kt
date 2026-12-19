package de.fegsb.event

import kotlinx.serialization.Serializable

@Serializable
data class EventSeriesModel(val created: List<EventModel>, val skipped: List<EventModel>)
