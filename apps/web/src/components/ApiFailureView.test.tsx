import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiFailureView } from './ApiFailureView'

describe('Fehlertexte der Planerseiten', () => {
    it.each([
        ['ABFRAGE_ABGESCHLOSSEN', 'Diese Abfrage ist abgeschlossen.'],
        ['NUTZER_GESPERRT', 'Der Zugang ist gesperrt.'],
    ])('nennt zu %s den Text für den Planer', (code, message) => {
        render(<ApiFailureView failure={{ status: 409, code }} />)

        expect(screen.getByRole('alert').textContent).toBe(message)
    })
})
