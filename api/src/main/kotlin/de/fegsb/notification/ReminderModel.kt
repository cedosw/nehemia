package de.fegsb.notification

import kotlinx.serialization.Serializable

@Serializable
data class ReminderModel(val emailCount: Int, val manualCount: Int)
