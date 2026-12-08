package de.fegsb.core

class EntityNotFoundException(entityName: String, identifier: Any) :
    RuntimeException("$entityName $identifier not found.")
