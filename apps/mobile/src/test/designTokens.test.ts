/**
 * @jest-environment node
 */
import { spawnSync } from 'node:child_process'

function ruleMessages(code: string, filePath: string) {
    const { stdout } = spawnSync('pnpm', ['exec', 'eslint', '--stdin', '--stdin-filename', filePath, '--format', 'json'], {
        cwd: process.cwd(),
        input: code,
        encoding: 'utf8',
    })
    const [result] = JSON.parse(stdout) as { messages: { ruleId: string | null; severity: number }[] }[]
    return result.messages.filter((message) => message.ruleId === 'design/nur-farb-tokens')
}

const festeFarbe = `export const A = () => <View className="bg-[#ff0000]" />`

describe('Lint-Regel für Designtokens in der App', () => {
    it.each([
        ['fester Farbwert', `export const A = () => <View className="bg-[#ff0000]" />`],
        ['Farbklasse der Standardpalette', `export const A = () => <Text className="text-blue-600" />`],
        ['Farbe in style', `export const A = () => <View style={{ backgroundColor: 'red' }} />`],
    ])('meldet %s', (_name, code) => {
        expect(ruleMessages(code, 'src/components/Beispiel.tsx')).toEqual([expect.objectContaining({ severity: 2 })])
    })

    it('lässt Tokens zu', () => {
        expect(ruleMessages(`export const A = () => <View className="bg-primary text-foreground" />`, 'src/components/Beispiel.tsx')).toEqual([])
    })

    it('nimmt src/components/ui aus', () => {
        expect(ruleMessages(festeFarbe, 'src/components/ui/beispiel.tsx')).toEqual([])
    })
})
