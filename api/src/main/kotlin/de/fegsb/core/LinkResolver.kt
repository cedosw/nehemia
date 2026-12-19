package de.fegsb.core

interface LinkResolver {
    fun resolve(token: LinkToken): LinkIdentity?

    fun isValidToken(token: LinkToken): Boolean
}
