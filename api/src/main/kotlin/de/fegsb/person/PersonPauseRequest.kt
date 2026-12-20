package de.fegsb.person

import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable

@Serializable
data class PersonPauseRequest(val until: LocalDate? = null)
