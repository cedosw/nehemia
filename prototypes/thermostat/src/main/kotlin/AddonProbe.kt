import java.io.File
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.time.Duration
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

private val TIME = DateTimeFormatter.ofPattern("dd.MM. HH:mm:ss")
private val ZONE = ZoneId.of("Europe/Berlin")
private const val HISTORY = 60

object AddonProbe {
    @JvmStatic
    fun main(args: Array<String>) {
        val page = File(args[0], "index.html")
        val startsFile = File(args[1], "starts")
        val testLog = File(args[1], "geraetetest-0.3.log")
        val version = args[2]
        val interval = Duration.ofSeconds(args[3].toLong())
        val starts = (startsFile.takeIf { it.exists() }?.readText()?.trim()?.toIntOrNull() ?: 0) + 1
        startsFile.writeText("$starts\n")
        val client = XmlRpcClient(URI("http://127.0.0.1:32010/"), "", "", Duration.ofSeconds(10))
        val web = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build()
        val started = now()
        val history = ArrayDeque<String>()
        var addresses = emptyList<String>()

        fun anonymous(text: String) =
            addresses.foldIndexed(text) { index, result, address -> result.replace(address, "T${index + 1}") }

        fun publish() = write(page, render(version, starts, started, testLog, history))

        val deviceTest =
            DeviceTest(
                File(args[1], "geraetetest-0.3"),
                starts,
                Commander(),
                { LocalDateTime.now(ZONE) },
                { Thermostat(client, Generation.HOMEMATIC_IP, it) },
            ) {
                testLog.appendText("${now()}  ${anonymous(it)}\n")
                publish()
            }
        while (true) {
            val thermostats =
                try {
                    addresses = addresses(client)
                    addresses
                        .mapIndexed { index, address -> "T${index + 1} ${read(client, address)}" }
                        .joinToString("  ")
                        .ifEmpty { "keine Thermostate bekannt" }
                } catch (e: XmlRpcException) {
                    "Schnittstelle: ${e.message}"
                }
            val internet = internet(web)
            history.addFirst("${now()}  ${anonymous(thermostats)}  |  Internet: $internet")
            if (history.size > HISTORY) history.removeLast()
            publish()
            deviceTest.tick(addresses, clockTrusted = internet == "HTTP 200")
            Thread.sleep(interval)
        }
    }

    private fun now() = ZonedDateTime.now(ZONE).format(TIME)

    private fun addresses(client: XmlRpcClient): List<String> =
        (client.call("listDevices") as? List<*> ?: throw XmlRpcException("listDevices: unerwartete Antwort"))
            .map { it as Map<*, *> }
            .filter { (it["PARENT"] as? String).isNullOrEmpty() && "eTRV" in it["TYPE"].toString() }
            .map { it["ADDRESS"].toString() }
            .sorted()

    private fun read(
        client: XmlRpcClient,
        address: String,
    ): String =
        try {
            val s = Thermostat(client, Generation.HOMEMATIC_IP, address).status()
            val reachable =
                when (s.unreachable) {
                    true -> "NICHT ERREICHBAR"
                    null -> "noch keine Meldung"
                    false -> if (s.windowOpen) "ok, Fenster offen" else "ok"
                }
            "Soll ${s.setPoint ?: "-"} Ist ${s.actual ?: "-"} Funk ${s.rssiDevice ?: "-"} $reachable"
        } catch (e: XmlRpcException) {
            "Fehler ${e.message}"
        }

    private fun internet(web: HttpClient): String =
        try {
            val request =
                HttpRequest.newBuilder(URI("https://github.com/")).timeout(Duration.ofSeconds(10))
                    .method("HEAD", HttpRequest.BodyPublishers.noBody()).build()
            "HTTP ${web.send(request, HttpResponse.BodyHandlers.discarding()).statusCode()}"
        } catch (e: java.io.IOException) {
            "FEHLER ${e.javaClass.simpleName}"
        }

    private fun render(
        version: String,
        starts: Int,
        started: String,
        testLog: File,
        history: Collection<String>,
    ): String {
        val runtime = Runtime.getRuntime()
        val heap = (runtime.totalMemory() - runtime.freeMemory()) / 1_048_576
        val rss =
            File("/proc/self/status").readLines().firstOrNull { it.startsWith("VmRSS") }.orEmpty()
                .filter(Char::isDigit).toLongOrNull()?.div(1024)
        val test = testLog.takeIf { it.exists() }?.readLines()?.takeLast(HISTORY)?.joinToString("\n")
        val text =
            "Nehemia-Test $version (prüft Partymodus und Absenken, bitte nicht entfernen, bis unten FERTIG steht)\nStart Nr. $starts am $started\n" +
                "Java ${System.getProperty("java.version")}, ${System.getProperty("os.arch")}, " +
                "Benutzer ${System.getProperty("user.name")}\n" +
                "Speicher: $rss MB, davon Java-Daten $heap MB\n\n" +
                "Gerätetest:\n${test ?: "wartet auf Werte der Thermostate"}\n\n" +
                "Abfragen:\n" + history.joinToString("\n")
        val safe = text.replace("&", "&amp;").replace("<", "&lt;")
        return "<!DOCTYPE html><html lang=\"de\"><meta charset=\"utf-8\"><meta http-equiv=\"refresh\" content=\"30\">" +
            "<title>Nehemia-Test</title><pre>$safe</pre></html>"
    }

    private fun write(
        page: File,
        content: String,
    ) {
        val temporary = File(page.parentFile, "index.html.neu")
        temporary.writeText(content)
        Files.move(temporary.toPath(), page.toPath(), StandardCopyOption.REPLACE_EXISTING)
    }
}
