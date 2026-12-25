package de.fegsb.user

class SetupAdmin(private val email: String?) {
    fun hasEmail(candidate: String): Boolean = !email.isNullOrBlank() && candidate.equals(email, ignoreCase = true)
}
