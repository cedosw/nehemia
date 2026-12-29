package app.nehemia.core

class RequireAccountPermissionConfig {
    lateinit var accountResolver: AccountResolver
    var requireAnyPermission: Boolean = true
}
