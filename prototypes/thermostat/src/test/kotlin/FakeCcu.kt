import XmlRpc.child
import com.sun.net.httpserver.HttpServer
import org.w3c.dom.Element
import java.net.InetSocketAddress
import java.net.URI
import java.time.Duration
import java.util.concurrent.Executors

data class Call(
    val method: String,
    val params: List<Any?>,
)

const val TIMEOUT_MILLIS = 600L

class FakeCcu : AutoCloseable {
    val calls = mutableListOf<Call>()
    val values = mutableMapOf<String, MutableMap<String, Any>>()
    val master = mutableMapOf<String, MutableMap<String, Any>>()
    var onWrite: (Call) -> Reply = { Reply.APPLY }

    enum class Reply { APPLY, IGNORE, FAULT, TIMEOUT }

    private val server =
        HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
            executor = Executors.newCachedThreadPool()
            createContext("/") { exchange ->
                if (exchange.requestHeaders.getFirst("Authorization") != "Basic dGVzdDpnZWhlaW0=") {
                    exchange.sendResponseHeaders(401, -1)
                } else {
                    val body = respond(exchange.requestBody.readBytes()).toByteArray()
                    exchange.sendResponseHeaders(200, body.size.toLong())
                    exchange.responseBody.write(body)
                }
                exchange.close()
            }
            start()
        }

    val port get() = server.address.port

    fun client(
        password: String = "geheim",
        timeout: Duration = Duration.ofSeconds(5),
    ) = XmlRpcClient(URI("http://127.0.0.1:$port/"), "test", password, timeout)

    override fun close() = server.stop(0)

    private fun respond(request: ByteArray): String {
        val root = XmlRpc.parse(request)
        val params = root.child("params")!!.childNodes
        val call =
            Call(
                root.child("methodName")!!.textContent,
                (0 until params.length).map { XmlRpc.read((params.item(it) as Element).child("value")!!) },
            )
        calls += call
        val result: Any =
            if (call.method == "getParamset") {
                val paramsets = if (call.params[1] == "MASTER") master else values
                paramsets[call.params[0]] ?: emptyMap<String, Any>()
            } else {
                when (onWrite(call)) {
                    Reply.FAULT -> return fault()
                    Reply.APPLY -> apply(call)
                    Reply.IGNORE -> Unit
                    Reply.TIMEOUT -> Thread.sleep(TIMEOUT_MILLIS)
                }
                ""
            }
        return "<?xml version=\"1.0\" encoding=\"iso-8859-1\"?><methodResponse><params><param>" +
            XmlRpc.value(result) + "</param></params></methodResponse>"
    }

    private fun apply(call: Call) {
        val address = call.params[0] as String
        val written =
            if (call.method == "setValue") {
                mapOf(call.params[1] to call.params[2])
            } else {
                call.params[2] as Map<*, *>
            }
        val paramsets = if (call.method == "putParamset" && call.params[1] == "MASTER") master else values
        val paramset = paramsets.getOrPut(address) { mutableMapOf() }
        written.forEach { (key, value) ->
            paramset[if (key == "CONTROL_MODE") "SET_POINT_MODE" else key as String] = value!!
        }
    }

    private fun fault() =
        "<?xml version=\"1.0\"?><methodResponse><fault>" +
            XmlRpc.value(mapOf("faultCode" to -1, "faultString" to "Failure")) +
            "</fault></methodResponse>"
}
