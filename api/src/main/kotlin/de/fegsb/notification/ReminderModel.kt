package de.fegsb.notification

import kotlinx.serialization.Serializable

@Serializable
data class ReminderModel(val pushCount: Int, val emailCount: Int, val manualCount: Int)
