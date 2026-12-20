import { personalLinkToken } from './personalLink'

describe('personalLinkToken', () => {
    it.each([
        ['https://nehemia.example.org/l/abc_DEF-123', 'abc_DEF-123'],
        ['  https://nehemia.example.org/l/abc123/  ', 'abc123'],
        ['https://nehemia.example.org/l/abc123?x=1', 'abc123'],
        ['nehemia://l/abc123', 'abc123'],
    ])('liest den Token aus %s', (text, token) => {
        expect(personalLinkToken(text)).toBe(token)
    })

    it.each(['', 'abc123', 'https://nehemia.example.org/', 'https://nehemia.example.org/l/', 'https://nehemia.example.org/l/abc/verfuegbarkeit'])(
        'erkennt %j nicht als persönlichen Link',
        (text) => {
            expect(personalLinkToken(text)).toBeUndefined()
        }
    )
})
