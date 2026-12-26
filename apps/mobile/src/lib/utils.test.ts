import { cn } from '@/lib/utils'

describe('cn', () => {
    it('hält die Logo-Größe nicht für eine Farbe', () => {
        expect(cn('text-foreground', 'text-logo')).toBe('text-foreground text-logo')
    })
})
