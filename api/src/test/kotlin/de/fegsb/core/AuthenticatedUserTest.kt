@file:OptIn(ExperimentalUuidApi::class)

package de.fegsb.core

import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isFalse
import strikt.assertions.isTrue
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

class AuthenticatedUserTest {
    private val areaA = Uuid.random()
    private val areaB = Uuid.random()

    @Test
    fun shouldPlanOnlyAreaWithPermission() {
        val user = AuthenticatedUser(userId = Uuid.random(), plannableAreaIds = setOf(areaA), hasAllPermissions = false)

        expectThat(user.mayPlan(areaA)).isTrue()
        expectThat(user.mayPlan(areaB)).isFalse()
    }

    @Test
    fun shouldHaveNoPermissionWithoutAreas() {
        val user = AuthenticatedUser(userId = Uuid.random(), plannableAreaIds = emptySet(), hasAllPermissions = false)

        expectThat(user.hasAnyPermission()).isFalse()
    }

    @Test
    fun shouldHaveAnyPermissionWithOneArea() {
        val user = AuthenticatedUser(userId = Uuid.random(), plannableAreaIds = setOf(areaA), hasAllPermissions = false)

        expectThat(user.hasAnyPermission()).isTrue()
    }

    @Test
    fun shouldPlanEveryAreaWithAllPermissions() {
        val user = AuthenticatedUser(userId = Uuid.random(), plannableAreaIds = emptySet(), hasAllPermissions = true)

        expectThat(user.hasAnyPermission()).isTrue()
        expectThat(user.mayPlan(areaB)).isTrue()
    }
}
