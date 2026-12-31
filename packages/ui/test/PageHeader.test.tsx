import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { PageHeader } from '@repo/ui/components/PageHeader'

describe('PageHeader', () => {
    it('zeigt auch kompakt den Rückweg über dem Titel', () => {
        render(<PageHeader variant="compact" title="Musik im Mai" backLink={<a href="/l/token">Zurück</a>} />)

        const backLink = screen.getByRole('link', { name: 'Zurück' })
        const title = screen.getByRole('heading', { level: 1 })
        expect(backLink.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('stellt mit toolbar die Knöpfe um den Titel und lässt ihn fokussieren', () => {
        const titleRef = createRef<HTMLHeadingElement>()
        render(<PageHeader title="Januar 2027" titleRef={titleRef} toolbar={{ leading: <button type="button">Heute</button>, trailing: <button type="button">Monat</button> }} />)

        const title = screen.getByRole('heading', { level: 1, name: 'Januar 2027' })
        expect(screen.getByRole('button', { name: 'Heute' }).compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(title.compareDocumentPosition(screen.getByRole('button', { name: 'Monat' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        titleRef.current!.focus()
        expect(document.activeElement).toBe(title)
    })
})
