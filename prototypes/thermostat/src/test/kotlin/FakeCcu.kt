import XmlRpc.child
import com.sun.net.httpserver.HttpServer
import org.w3c.dom.Element
import java.net.InetSocketAddress
import java.net.URI

data class Call(
    val method: String,
    val params: List<Any?>,
)

class FakeCcu : AutoCloseable {
    val calls = mutableListOf<Call>()
    val values = mutableMapOf<String, MutableMap<String, Any>>()
    var onWrite: (Call) -> Reply = { Reply.APPLY }

    enum class Reply { APPLY, IGNORE, FAULT }

    private val server =
        HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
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

    fun client(password: String = "geheim") = XmlRpcClient(URI("http://127.0.0.1:$port/"), "test", password)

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
                values[call.params[0]] ?: emptyMap<String, Any>()
            } else {
                when (onWrite(call)) {
                    Reply.FAULT -> return fault()
                    Reply.APPLY -> apply(call)
                    Reply.IGNORE -> Unit
                }
                ""
            }
        return "<?xml version=\"1.0\" encoding=\"iso-8859-1\"?><methodResponse><params><param>" +
            XmlRpc.value(result) + "</param></params></methodResponse>"
    }

    private fun apply(call: Call) {
        val channel = values.getOrPut(call.params[0] as String) { mutableMapOf() }
        if (call.method == "setValue") {
            channel[call.params[1] as String] = call.params[2]!!
        } else if (call.params[1] == "VALUES") {
            (call.params[2] as Map<*, *>).forEach { (key, value) ->
                channel[if (key == "CONTROL_MODE") "SET_POINT_MODE" else key as String] = value!!
            }
        }
    }

    private fun fault() =
        "<?xml version=\"1.0\"?><methodResponse><fault>" +
            XmlRpc.value(mapOf("faultCode" to -1, "faultString" to "Failure")) +
            "</fault></methodResponse>"
}
