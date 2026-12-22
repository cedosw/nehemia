package de.fegsb.notification

data class PushContent(val title: String, val body: String, val data: Map<String, String>)
