package app.nehemia.core.db

const val UNIQUE_VIOLATION_STATE = "23505"

// Postgres meldet ON DELETE RESTRICT mit 23001, andere Fremdschlüsselverletzungen mit 23503.
val REFERENCE_VIOLATION_STATES = setOf("23001", "23503")
