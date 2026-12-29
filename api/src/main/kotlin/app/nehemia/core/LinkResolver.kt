package app.nehemia.core

interface LinkResolver {
    fun resolve(token: LinkToken): LinkIdentity?

    fun isValidToken(token: LinkToken): Boolean
}
