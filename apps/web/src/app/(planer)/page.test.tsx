import { describe, expect, it } from 'vitest'
import Home from './page'

describe('Startseite', () => {
    it('leitet auf die Abfragen weiter', () => {
        expect(() => Home()).toThrowError(expect.objectContaining({ digest: expect.stringContaining('/abfragen') }))
    })
})
