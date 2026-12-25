package de.fegsb.user

import java.time.Duration

class KeycloakSettings(
    val url: String,
    val realm: String,
    val clientId: String,
    val clientSecret: String,
    val timeout: Duration,
)
