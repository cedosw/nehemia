package de.fegsb.core

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class EntityNotFoundException(entityName: String, id: Uuid) : RuntimeException("$entityName $id not found.")
