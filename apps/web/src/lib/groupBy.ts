export function groupBy<Item>(items: Item[], keyOf: (item: Item) => string) {
    const groups = new Map<string, Item[]>()
    for (const item of items) {
        groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item])
    }
    return [...groups]
}
