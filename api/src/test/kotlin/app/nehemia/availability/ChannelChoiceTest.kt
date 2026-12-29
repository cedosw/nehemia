package app.nehemia.availability

import app.nehemia.user.BoundDevicePushTarget
import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid

@OptIn(ExperimentalUuidApi::class)
class ChannelChoiceTest {
    private val device = BoundDevicePushTarget(Uuid.random(), "ExponentPushToken[abc]")
    private val email = EmailContact("a@mail.test", "https://web.test/l/token")

    @Test
    fun shouldChoosePushWhenPersonHasDeviceAndPushIsAllowed() {
        expectThat(chooseChannel(Reachability(email, listOf(device)), pushAllowed = true))
            .isEqualTo(ChannelChoice.Push(listOf(device)))
    }

    @Test
    fun shouldChooseEmailWhenPushIsNotAllowedForContent() {
        expectThat(chooseChannel(Reachability(email, listOf(device)), pushAllowed = false))
            .isEqualTo(ChannelChoice.Email(email))
    }

    @Test
    fun shouldChooseEmailWithoutDevice() {
        expectThat(chooseChannel(Reachability(email, emptyList()), pushAllowed = true))
            .isEqualTo(ChannelChoice.Email(email))
    }

    @Test
    fun shouldChooseManualWhenNothingIsReachable() {
        expectThat(chooseChannel(Reachability(null, emptyList()), pushAllowed = true)).isEqualTo(ChannelChoice.Manual)
        expectThat(chooseChannel(Reachability(null, listOf(device)), pushAllowed = false))
            .isEqualTo(ChannelChoice.Manual)
    }
}
