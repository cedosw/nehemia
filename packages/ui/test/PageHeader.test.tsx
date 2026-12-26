import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageHeader } from '@repo/ui/components/PageHeader'

describe('PageHeader', () => {
    it('zeigt auch kompakt den Rückweg über dem Titel', () => {
        render(<PageHeader variant="compact" title="Musik im Mai" backLink={<a href="/l/token">Zurück</a>} />)

        const backLink = screen.getByRole('link', { name: 'Zurück' })
        const title = screen.getByRole('heading', { level: 1 })
        expect(backLink.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
})
