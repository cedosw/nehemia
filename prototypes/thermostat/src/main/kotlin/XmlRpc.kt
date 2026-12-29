import org.w3c.dom.Element
import java.io.ByteArrayInputStream
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.util.Base64
import javax.xml.parsers.DocumentBuilderFactory

class XmlRpcException(message: String) : Exception(message)

class XmlRpcClient(
    private val endpoint: URI,
    user: String,
    password: String,
    private val timeout: Duration = Duration.ofSeconds(20),
) {
    private val authorization = "Basic " + Base64.getEncoder().encodeToString("$user:$password".toByteArray())
    private val http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(timeout).build()

    fun call(method: String, vararg params: Any): Any? {
        val request =
            HttpRequest
                .newBuilder(endpoint)
                .timeout(timeout)
                .header("Authorization", authorization)
                .header("Content-Type", "text/xml")
                .POST(HttpRequest.BodyPublishers.ofString(XmlRpc.methodCall(method, params.toList())))
                .build()
        val response =
            try {
                http.send(request, HttpResponse.BodyHandlers.ofByteArray())
            } catch (e: java.io.IOException) {
                throw XmlRpcException("$method: OpenCCU nicht erreichbar (${e.javaClass.simpleName})")
            }
        if (response.statusCode() != 200) throw XmlRpcException("$method: HTTP ${response.statusCode()}")
        return XmlRpc.parseResponse(response.body())
    }
}

object XmlRpc {
    fun methodCall(
        method: String,
        params: List<Any>,
    ): String =
        "<?xml version=\"1.0\"?><methodCall><methodName>$method</methodName><params>" +
            params.joinToString("") { "<param>${value(it)}</param>" } +
            "</params></methodCall>"

    fun value(value: Any): String {
        val inner =
            when (value) {
                is Boolean -> "<boolean>${if (value) 1 else 0}</boolean>"
                is Int -> "<i4>$value</i4>"
                is Double -> "<double>$value</double>"
                is String -> "<string>${escape(value)}</string>"
                is Map<*, *> ->
                    value.entries.joinToString("", "<struct>", "</struct>") {
                        "<member><name>${escape(it.key.toString())}</name>${value(it.value!!)}</member>"
                    }
                else -> error("Nicht unterstützter Typ ${value.javaClass.simpleName}")
            }
        return "<value>$inner</value>"
    }

    fun parseResponse(body: ByteArray): Any? =
        try {
            resultOf(body)
        } catch (e: XmlRpcException) {
            throw e
        } catch (e: Exception) {
            throw XmlRpcException("Unlesbare Antwort (${e.javaClass.simpleName})")
        }

    private fun resultOf(body: ByteArray): Any? {
        val root = parse(body)
        root.child("fault")?.let { fault ->
            val details = read(fault.child("value")!!) as Map<*, *>
            throw XmlRpcException("Fehler ${details["faultCode"]}: ${details["faultString"]}")
        }
        val result = root.child("params")?.child("param")?.child("value") ?: return null
        return read(result)
    }

    fun parse(body: ByteArray): Element {
        val factory = DocumentBuilderFactory.newInstance()
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true)
        return factory.newDocumentBuilder().parse(ByteArrayInputStream(body)).documentElement
    }

    fun read(value: Element): Any? {
        val typed = value.children().firstOrNull() ?: return value.textContent
        return when (typed.tagName) {
            "boolean" -> typed.textContent.trim() == "1"
            "i4", "int" -> typed.textContent.trim().toInt()
            "double" -> typed.textContent.trim().toDouble()
            "struct" ->
                typed.children().associate { it.child("name")!!.textContent to read(it.child("value")!!) }
            "array" -> typed.child("data")!!.children().map { read(it) }
            else -> typed.textContent
        }
    }

    private fun escape(text: String) = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    private fun Element.children(): List<Element> =
        (0 until childNodes.length).map { childNodes.item(it) }.filterIsInstance<Element>()

    fun Element.child(name: String): Element? = children().firstOrNull { it.tagName == name }
}
