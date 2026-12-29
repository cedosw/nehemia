@file:OptIn(ExperimentalUuidApi::class)

package app.nehemia.core

import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isFalse
import strikt.assertions.isTrue
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AuthenticatedUserTest {
    private val ministryA = Uuid.random()
    private val ministryB = Uuid.random()

    @Test
    fun shouldPlanOnlyMinistryWithPermission() {
        val user =
            AuthenticatedUser(
                userId = Uuid.random(),
                plannableMinistryIds = setOf(ministryA),
                hasAllPermissions = false,
            )

        expectThat(user.mayPlan(ministryA)).isTrue()
        expectThat(user.mayPlan(ministryB)).isFalse()
    }

    @Test
    fun shouldHaveNoPermissionWithoutMinistries() {
        val user =
            AuthenticatedUser(userId = Uuid.random(), plannableMinistryIds = emptySet(), hasAllPermissions = false)

        expectThat(user.hasAnyPermission()).isFalse()
    }

    @Test
    fun shouldHaveAnyPermissionWithOneMinistry() {
        val user =
            AuthenticatedUser(
                userId = Uuid.random(),
                plannableMinistryIds = setOf(ministryA),
                hasAllPermissions = false,
            )

        expectThat(user.hasAnyPermission()).isTrue()
    }

    @Test
    fun shouldPlanEveryMinistryWithAllPermissions() {
        val user =
            AuthenticatedUser(userId = Uuid.random(), plannableMinistryIds = emptySet(), hasAllPermissions = true)

        expectThat(user.hasAnyPermission()).isTrue()
        expectThat(user.mayPlan(ministryB)).isTrue()
    }
}
