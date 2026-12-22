package de.fegsb.availability

import de.fegsb.user.BoundDevicePushTarget

data class Reachability(val emailContact: EmailContact?, val pushTargets: List<BoundDevicePushTarget>)
