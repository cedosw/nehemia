package app.nehemia.architecture

import strikt.api.expectThat
import strikt.assertions.containsExactly
import strikt.assertions.isEmpty
import kotlin.test.Test

class ErrorStatusReferencesTest {
    @Test
    fun `findet Fehlerstatus in respond und respondText`(): Unit {
        val source = """
            call.respond(HttpStatusCode.NotFound)
            call.respondText("x", status = HttpStatusCode.BadRequest)
            call.respondText(text, type, HttpStatusCode.Forbidden)
        """
        expectThat(errorStatusReferences(source)).containsExactly("NotFound", "BadRequest", "Forbidden")
    }

    @Test
    fun `findet Fehlerstatus in response status, Variablen und Konstruktor`(): Unit {
        val source = """
            call.response.status(HttpStatusCode.Conflict)
            val status = HttpStatusCode.InternalServerError
            val custom = HttpStatusCode(404, "Nope")
            val parsed = HttpStatusCode.fromValue(409)
        """
        expectThat(errorStatusReferences(source))
            .containsExactly("Conflict", "InternalServerError", "HttpStatusCode(…)", "fromValue")
    }

    @Test
    fun `erlaubt Erfolgsstatus`(): Unit {
        val source = """
            call.respond(HttpStatusCode.Created, model)
            call.respond(HttpStatusCode.NoContent)
        """
        expectThat(errorStatusReferences(source)).isEmpty()
    }

    @Test
    fun `erlaubt Fehlerstatus als Argument von describeJson`(): Unit {
        val source = """
            }.describeJson<PersonRequest, PersonModel>(
                "updatePerson",
                HttpStatusCode.NotFound,
                HttpStatusCode.BadRequest,
            )
            get { }.describeJson<Foo>("getFoo", HttpStatusCode.NotFound)
        """
        expectThat(errorStatusReferences(source)).isEmpty()
    }

    @Test
    fun `findet Fehlerstatus neben describeJson`(): Unit {
        val source = """
            get { call.respond(HttpStatusCode.NotFound) }.describeJson<Foo>("getFoo", HttpStatusCode.NotFound)
        """
        expectThat(errorStatusReferences(source)).containsExactly("NotFound")
    }
}
