@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.availability

import app.nehemia.event.EventAssignmentModel
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.containsExactlyInAnyOrder
import strikt.assertions.isEmpty
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class PlanningWarningCalculatorTest {
    private val calculator = PlanningWarningCalculator()
    private val firstEvent = Uuid.random()
    private val secondEvent = Uuid.random()
    private val leadership = Uuid.random()
    private val piano = Uuid.random()
    private val person = Uuid.random()

    @Test
    fun shouldWarnPerEventAboutUnfilledMandatoryRole() {
        val warnings = calculator.calculate(
            eventIds = listOf(firstEvent, secondEvent),
            mandatoryRoleIds = listOf(leadership),
            assignments = listOf(EventAssignmentModel(firstEvent, person, leadership)),
            answersByPersonAndEvent = emptyMap(),
            roleIdsByPerson = mapOf(person to setOf(leadership)),
        )

        expectThat(warnings).containsExactly(
            PlanningWarningModel(PlanningWarningType.MANDATORY_ROLE_UNFILLED, secondEvent, leadership),
        )
    }

    @Test
    fun shouldWarnAboutAssignmentDespiteNoOnlyForThatEvent() {
        val warnings = calculator.calculate(
            eventIds = listOf(firstEvent, secondEvent),
            mandatoryRoleIds = emptyList(),
            assignments = listOf(
                EventAssignmentModel(firstEvent, person, piano),
                EventAssignmentModel(secondEvent, person, piano),
            ),
            answersByPersonAndEvent = mapOf(
                person to mapOf(firstEvent to AvailabilityAnswer.NO, secondEvent to AvailabilityAnswer.IF_NEEDED),
            ),
            roleIdsByPerson = mapOf(person to setOf(piano)),
        )

        expectThat(warnings).containsExactly(
            PlanningWarningModel(PlanningWarningType.ASSIGNED_DESPITE_UNAVAILABLE, firstEvent, piano, person),
        )
    }

    @Test
    fun shouldWarnAboutAssignmentWithoutMatchingRole() {
        val warnings = calculator.calculate(
            eventIds = listOf(firstEvent),
            mandatoryRoleIds = emptyList(),
            assignments = listOf(EventAssignmentModel(firstEvent, person, piano)),
            answersByPersonAndEvent = emptyMap(),
            roleIdsByPerson = mapOf(person to setOf(leadership)),
        )

        expectThat(warnings).containsExactly(
            PlanningWarningModel(PlanningWarningType.ASSIGNED_WITHOUT_MATCHING_ROLE, firstEvent, piano, person),
        )
    }

    @Test
    fun shouldGiveBothWarningsForOneAssignment() {
        val warnings = calculator.calculate(
            eventIds = listOf(firstEvent),
            mandatoryRoleIds = emptyList(),
            assignments = listOf(EventAssignmentModel(firstEvent, person, piano)),
            answersByPersonAndEvent = mapOf(person to mapOf(firstEvent to AvailabilityAnswer.NO)),
            roleIdsByPerson = emptyMap(),
        )

        expectThat(warnings).containsExactlyInAnyOrder(
            PlanningWarningModel(PlanningWarningType.ASSIGNED_DESPITE_UNAVAILABLE, firstEvent, piano, person),
            PlanningWarningModel(PlanningWarningType.ASSIGNED_WITHOUT_MATCHING_ROLE, firstEvent, piano, person),
        )
    }

    @Test
    fun shouldNotWarnWhenEverythingIsFine() {
        val warnings = calculator.calculate(
            eventIds = listOf(firstEvent),
            mandatoryRoleIds = listOf(leadership),
            assignments = listOf(EventAssignmentModel(firstEvent, person, leadership)),
            answersByPersonAndEvent = mapOf(person to mapOf(firstEvent to AvailabilityAnswer.YES)),
            roleIdsByPerson = mapOf(person to setOf(leadership)),
        )

        expectThat(warnings).isEmpty()
    }
}
