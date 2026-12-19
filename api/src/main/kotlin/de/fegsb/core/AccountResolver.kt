package de.fegsb.core

interface AccountResolver {
    fun resolve(identity: TokenIdentity): AuthenticatedUser
}
