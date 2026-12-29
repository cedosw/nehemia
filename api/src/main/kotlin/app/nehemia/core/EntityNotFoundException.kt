package app.nehemia.core

class EntityNotFoundException(entityName: String, identifier: Any) :
    ProblemException(ProblemCode.NICHT_GEFUNDEN, "$entityName $identifier not found.")
