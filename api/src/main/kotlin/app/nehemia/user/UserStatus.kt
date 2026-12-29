package app.nehemia.user

enum class UserStatus {
    INVITED,
    ACTIVE,
    LOCKED,
    ARCHIVED,
    ;

    val isBlocked: Boolean get() = this == LOCKED || this == ARCHIVED
}
