package app.nehemia.availability

import org.junit.Test
import strikt.api.expectThat
import strikt.assertions.isEqualTo

class AvailabilityResponseStatusTest {
    @Test
    fun shouldBeNoneWithoutAnswers() {
        expectThat(AvailabilityResponseStatus.of(answeredEventCount = 0, eventCount = 3))
            .isEqualTo(AvailabilityResponseStatus.NONE)
    }

    @Test
    fun shouldBeIncompleteWithSomeAnswers() {
        expectThat(AvailabilityResponseStatus.of(answeredEventCount = 2, eventCount = 3))
            .isEqualTo(AvailabilityResponseStatus.INCOMPLETE)
    }

    @Test
    fun shouldBeCompleteWithAllAnswers() {
        expectThat(AvailabilityResponseStatus.of(answeredEventCount = 3, eventCount = 3))
            .isEqualTo(AvailabilityResponseStatus.COMPLETE)
    }
}
