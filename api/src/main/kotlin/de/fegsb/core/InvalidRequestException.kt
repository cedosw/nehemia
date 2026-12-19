package de.fegsb.core

class InvalidRequestException(message: String) : ProblemException(ProblemCode.UNGUELTIGE_ANFRAGE, message)
