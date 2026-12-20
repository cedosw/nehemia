package de.fegsb.core

class RequireAccountPermissionConfig {
    lateinit var accountResolver: AccountResolver
    var requireAnyPermission: Boolean = true
}
