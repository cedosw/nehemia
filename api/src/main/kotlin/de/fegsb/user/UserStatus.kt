package de.fegsb.user

enum class UserStatus {
    INVITED,
    ACTIVE,
    LOCKED,
    ;

    val isBlocked: Boolean get() = this == LOCKED
}
