package app.nehemia.availability

import app.nehemia.user.BoundDevicePushTarget

data class Reachability(val emailContact: EmailContact?, val pushTargets: List<BoundDevicePushTarget>)
