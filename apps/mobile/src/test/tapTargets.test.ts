/**
 * @jest-environment node
 */
import { compiledStyleSheet } from '@/test/compiledStyleSheet'

describe('Maße in der App', () => {
    let styleSheet: ReturnType<typeof compiledStyleSheet>

    beforeAll(() => {
        styleSheet = compiledStyleSheet()
    }, 30_000)

    it('macht Tippflächen mit h-11 im Build 44 px hoch', () => {
        expect(styleSheet.rulesFor('h-11').map((rule) => rule.d)).toEqual([[{ height: 44 }]])
    })
})
