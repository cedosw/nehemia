package app.nehemia.availability

import kotlin.uuid.Uuid

class PlanningWithReachability(val planning: AvailabilityPlanningModel, val reachabilities: Map<Uuid, Reachability>)
