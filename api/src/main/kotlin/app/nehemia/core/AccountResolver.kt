package app.nehemia.core

interface AccountResolver {
    fun resolve(identity: TokenIdentity): AuthenticatedUser
}
