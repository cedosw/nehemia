package de.fegsb.user

import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable

@Serializable
data class PersonalLinkModel(val url: String, val createdAt: LocalDateTime)
