package app.nehemia.architecture

import com.lemonappdev.konsist.api.verify.assertTrue
import kotlin.test.Test

class OneClassPerFileTest {
    @Test
    fun `eine Datei hat hoechstens eine Top-Level-Klasse, -Schnittstelle, -Objekt oder -Typalias`(): Unit {
        allFiles.assertTrue(
            additionalMessage = "Regel „Eine Klasse pro Datei“: Pro Datei höchstens eine Top-Level-Deklaration. " +
                "Top-Level-Funktionen und -Properties sind erlaubt, verschachtelte @Resource-Klassen auch. $ADR",
        ) { it.topLevelTypes().size <= 1 }
    }

    @Test
    fun `der Dateiname entspricht dem Namen der Top-Level-Deklaration`(): Unit {
        allFiles.filter { it.topLevelTypes().size == 1 }.assertTrue(
            additionalMessage = "Regel „Eine Klasse pro Datei“: Foo.kt enthält Foo. $ADR",
        ) { it.topLevelTypes().single().name == it.name }
    }
}
