package app.nehemia.core

class ForbiddenException(code: ProblemCode, message: String) : ProblemException(code, message)
