package de.fegsb.core

class ForbiddenException(code: ProblemCode, message: String) : ProblemException(code, message)
