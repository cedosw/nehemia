package app.nehemia.architecture

private val NON_ERROR_STATUS_NAMES = setOf(
    "Continue", "SwitchingProtocols", "Processing",
    "OK", "Created", "Accepted", "NonAuthoritativeInformation", "NoContent", "ResetContent", "PartialContent",
    "MultiStatus",
    "MultipleChoices", "MovedPermanently", "Found", "SeeOther", "NotModified", "UseProxy", "TemporaryRedirect",
    "PermanentRedirect",
)

private val STATUS_REFERENCE = Regex("""\bHttpStatusCode\s*(?:\.\s*(\w+)|\()""")

private val DESCRIBE_JSON_CALL = Regex("""\bdescribeJson\b""")

fun errorStatusReferences(source: String): List<String> = STATUS_REFERENCE.findAll(withoutDescribeJsonCalls(source))
    .map { it.groupValues[1] }
    .filter { name -> name.isEmpty() || name !in NON_ERROR_STATUS_NAMES }
    .map { name -> name.ifEmpty { "HttpStatusCode(…)" } }
    .toList()

private fun withoutDescribeJsonCalls(source: String): String {
    val result = StringBuilder()
    var position = 0
    for (call in DESCRIBE_JSON_CALL.findAll(source)) {
        if (call.range.first < position) continue
        result.append(source, position, call.range.first)
        position = endOfCall(source, call.range.last + 1)
    }
    return result.append(source, position, source.length).toString()
}

private fun endOfCall(source: String, from: Int): Int {
    val openingParenthesis = source.indexOf('(', from)
    if (openingParenthesis < 0) return from
    var depth = 0
    for (index in openingParenthesis until source.length) {
        when (source[index]) {
            '(' -> depth++
            ')' -> if (--depth == 0) return index + 1
        }
    }
    return source.length
}
