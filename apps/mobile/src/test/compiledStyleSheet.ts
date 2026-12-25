import { spawnSync } from 'node:child_process'

type Rule = { d?: unknown[]; m?: unknown[] }
type StyleSheet = { s: [className: string, rules: Rule[]][] }

// Der Compiler läuft in einem eigenen Prozess, weil Jest die ES-Module von Tailwind nicht lädt
export function compiledStyleSheet() {
    const { stdout, stderr, status } = spawnSync('node', ['src/test/compileGlobalCss.cjs'], { cwd: process.cwd(), encoding: 'utf8' })
    if (status !== 0) throw new Error(stderr)
    const styleSheet = JSON.parse(stdout) as StyleSheet
    return {
        rulesFor: (className: string) => styleSheet.s.find(([name]) => name === className)?.[1] ?? [],
    }
}
