package de.fegsb.notification

import io.ktor.resources.Resource
import kotlin.uuid.Uuid

@Resource("/persons/{personId}/personal-link/send")
class PersonalLinkMails(val personId: Uuid)
