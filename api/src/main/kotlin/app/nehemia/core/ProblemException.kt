package app.nehemia.core

open class ProblemException(val code: ProblemCode, message: String) : RuntimeException(message)
