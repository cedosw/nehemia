package app.nehemia.user

class SetupAdmin(private val email: String?) {
    fun hasEmail(candidate: String): Boolean = !email.isNullOrBlank() && candidate.equals(email, ignoreCase = true)

    fun isLinkedTo(user: UserModel): Boolean = user.keycloakId != null && hasEmail(user.email)
}
