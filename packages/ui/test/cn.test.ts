import { describe, expect, it } from 'vitest'
import { cn } from '@repo/ui/lib/utils'

describe('cn', () => {
    it('behält die Textfarbe neben einer Logo-Größe', () => {
        expect(cn('text-foreground', 'text-logo')).toBe('text-foreground text-logo')
    })
})
