import type { EventTypeModel } from '@repo/api-client'
import { Field } from '@repo/ui/components/Field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/ui/select'

export function defaultTypeId(eventTypes: EventTypeModel[]) {
    return eventTypes.find((type) => type.isDefault)?.id ?? ''
}

export function Veranstaltungsartauswahl({ eventTypes, value, onChange, currentTypeId }: { eventTypes: EventTypeModel[]; value: string; onChange: (typeId: string) => void; currentTypeId?: string }) {
    const selectable = eventTypes.filter((type) => !type.isArchived || type.id === currentTypeId)
    const names = Object.fromEntries(selectable.map((type) => [type.id, type.name]))
    return (
        <Field label="Art">
            <Select items={names} value={value} onValueChange={(typeId) => onChange(typeId ?? '')}>
                <SelectTrigger className="w-full" aria-label="Art">
                    <SelectValue placeholder="Art wählen" />
                </SelectTrigger>
                <SelectContent>
                    {selectable.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                            {type.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    )
}
