export function toLocalDateTime(inputValue: string) {
    return inputValue.length === 16 ? `${inputValue}:00` : inputValue
}

export function toInputValue(localDateTime: string) {
    return localDateTime.slice(0, 16)
}
