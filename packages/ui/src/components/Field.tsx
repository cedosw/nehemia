'use client'

import { Field as FieldPrimitive } from '@base-ui/react/field'
import type { ReactNode } from 'react'

export function Field({ label, error, children }: { label: string; error?: ReactNode; children: ReactNode }) {
    return (
        <FieldPrimitive.Root invalid={Boolean(error)} className="space-y-1">
            <label className="block space-y-1 text-sm font-medium">
                <span className="block">{label}</span>
                {children}
            </label>
            <FieldPrimitive.Error match={Boolean(error)} className="text-sm text-destructive">
                {error}
            </FieldPrimitive.Error>
        </FieldPrimitive.Root>
    )
}
