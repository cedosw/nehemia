@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

data class LinkIdentity(val userId: Uuid, val personId: Uuid, val deviceId: Uuid? = null)
