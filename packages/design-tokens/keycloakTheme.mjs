// Keycloak kann theme.css und drawings.json nicht einbinden. Dieses Skript erzeugt daraus die Kopie im Login-Theme.
// Aufruf: pnpm --filter @repo/design-tokens keycloak-theme
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repository = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const theme = join(repository, 'betrieb/keycloak/themes/nehemia')
export const generatedDirectory = join(theme, 'login/resources/erzeugt')
const faviconPath = join(theme, 'login/resources/img/favicon.ico')
const composePath = join(repository, 'betrieb/compose.yml')
const stampLine = /(de\.fegsb\.theme-stand: ")[^"]*(")/

const themeCss = readFileSync(join(repository, 'packages/design-tokens/theme.css'), 'utf8')
const drawings = JSON.parse(readFileSync(join(repository, 'packages/design-tokens/drawings.json'), 'utf8'))
const declarations = [.../:root \{([^}]*)\}/.exec(themeCss)[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(
    ([, name, value]) => ({ name, value }),
)
const tokens = new Map(declarations.map(({ name, value }) => [name, value]))
const lightDark = /^light-dark\((#[0-9a-f]+), (#[0-9a-f]+)\)$/
const modes = { hell: 1, dunkel: 2 }

function colorOf(token, mode) {
    const value = tokens.get(token)
    const reference = /^var\(--([\w-]+)\)$/.exec(value ?? '')?.[1]
    if (reference) return colorOf(reference, mode)
    const color = lightDark.exec(value ?? '')?.[modes[mode]]
    if (!color) throw new Error(`Kein Farbwert für --${token}`)
    return color
}

const rounded = (number) => Number(number.toFixed(2))
const svg = (viewBox, width, height, content) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">${content}</svg>\n`

// Mit Variablen statt light-dark(), damit auch ältere Browser die Anmeldeseite in ihren Farben zeigen.
function tokensCss() {
    const block = (entries, indent) => entries.map(([name, value]) => `${indent}--${name}: ${value};`).join('\n')
    const light = declarations.map(({ name, value }) => [name, lightDark.exec(value)?.[modes.hell] ?? value])
    const dark = declarations.flatMap(({ name, value }) => {
        const color = lightDark.exec(value)?.[modes.dunkel]
        return color ? [[name, color]] : []
    })

    return `/* Erzeugt aus packages/design-tokens/theme.css, nicht von Hand ändern. */
:root {
${block(light, '    ')}
}

@media (prefers-color-scheme: dark) {
    :root {
${block(dark, '        ')}
    }
}
`
}

// Zwei versetzte Reihen als Kachel. Die Farbe setzt das Theme, die Kachel dient als Maske.
function wallSvg() {
    const { width, height, gap, radius } = drawings.wallStone
    const pitch = { x: width + gap, y: height + gap }
    const stone = (x, y) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/>`
    const stones = stone(0, 0) + stone(pitch.x / 2, pitch.y) + stone(-pitch.x / 2, pitch.y)

    return svg(`0 0 ${pitch.x} ${2 * pitch.y}`, pitch.x, 2 * pitch.y, stones)
}

// Verhältnisse zur Breite der Karte im Tor, damit das Tor mit ihr wächst und schrumpft.
function measuresCss() {
    const { width, height, gap } = drawings.wallStone
    const ratios = (name, { cardRadius, innerRadius, outerRadius }) => [
        [`tor-${name}-aussen`, Number((outerRadius / cardRadius).toFixed(4))],
        [`tor-${name}-pfeiler`, Number(((outerRadius - innerRadius) / (2 * cardRadius)).toFixed(4))],
    ]
    const measures = [
        ['mauer-kachel-breite', `${width + gap}px`],
        ['mauer-kachel-hoehe', `${2 * (height + gap)}px`],
        ...ratios('breit', drawings.gateArch.wide),
        ...ratios('schmal', drawings.gateArch.narrow),
    ]

    return `/* Erzeugt aus packages/design-tokens/drawings.json, nicht von Hand ändern. */
:root {
${measures.map(([name, value]) => `    --${name}: ${value};`).join('\n')}
}
`
}

function archSvg({ innerRadius, outerRadius, voussoirs }, mode) {
    const { colors, jointDegrees } = drawings.gateArch
    const point = (radius, degrees) => {
        const radians = (degrees * Math.PI) / 180
        return `${rounded(radius * Math.cos(radians))} ${rounded(-radius * Math.sin(radians))}`
    }
    const slot = 180 / voussoirs
    const paths = Array.from({ length: voussoirs }, (_, index) => {
        const [start, end] = [index * slot + jointDegrees / 2, (index + 1) * slot - jointDegrees / 2]
        const fromSide = Math.min(index, voussoirs - 1 - index)
        const color =
            index === (voussoirs - 1) / 2 ? colors.keystone : fromSide % 2 === 0 ? colors.stone : colors.alternate
        const outline =
            `M${point(outerRadius, start)}A${outerRadius} ${outerRadius} 0 0 0 ${point(outerRadius, end)}` +
            `L${point(innerRadius, end)}A${innerRadius} ${innerRadius} 0 0 1 ${point(innerRadius, start)}Z`
        return `<path fill="${colorOf(color, mode)}" d="${outline}"/>`
    })

    return svg(`${-outerRadius} ${-outerRadius} ${2 * outerRadius} ${outerRadius}`, 2 * outerRadius, outerRadius, paths.join(''))
}

function pillarSvg({ innerRadius, outerRadius, pillarStone }, mode) {
    const { colors } = drawings.gateArch
    const width = outerRadius - innerRadius
    const pitch = rounded(pillarStone.height + pillarStone.gap)
    const stones = [colors.stone, colors.alternate].map(
        (color, row) =>
            `<rect y="${rounded(row * pitch)}" width="${width}" height="${pillarStone.height}" fill="${colorOf(color, mode)}"/>`,
    )

    return svg(`0 0 ${width} ${rounded(2 * pitch)}`, width, rounded(2 * pitch), stones.join(''))
}

function gateLogoSvg(mode) {
    const { viewBox, arches, rects } = drawings.gate
    const shapes = [
        ...arches.map(({ d, color }) => `<path fill="${colorOf(color, mode)}" d="${d}"/>`),
        ...rects.map(
            ({ x, y, width, height, color }) =>
                `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${colorOf(color, mode)}"/>`,
        ),
    ]

    return svg(viewBox, 208, 208, shapes.join(''))
}

export function generatedFiles() {
    const files = new Map([
        [join(generatedDirectory, 'tokens.css'), Buffer.from(tokensCss())],
        [join(generatedDirectory, 'masse.css'), Buffer.from(measuresCss())],
        [join(generatedDirectory, 'mauer.svg'), Buffer.from(wallSvg())],
        [faviconPath, readFileSync(join(repository, 'apps/web/src/app/favicon.ico'))],
    ])
    const add = (name, content) => files.set(join(generatedDirectory, name), Buffer.from(content))

    for (const mode of Object.keys(modes)) {
        add(`logo-${mode}.svg`, gateLogoSvg(mode))
        for (const [name, width] of [['breit', 'wide'], ['schmal', 'narrow']]) {
            add(`bogen-${name}-${mode}.svg`, archSvg(drawings.gateArch[width], mode))
            add(`pfeiler-${name}-${mode}.svg`, pillarSvg(drawings.gateArch[width], mode))
        }
    }

    return files
}

const filesBelow = (directory) =>
    readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))

export function themeStamp() {
    const hash = createHash('sha256')
    for (const file of filesBelow(theme).sort()) {
        hash.update(relative(theme, file)).update(readFileSync(file))
    }
    return hash.digest('hex').slice(0, 12)
}

export const stampInCompose = () => stampLine.exec(readFileSync(composePath, 'utf8'))[0].split('"')[1]

export const filesInGeneratedDirectory = () => filesBelow(generatedDirectory)

function write() {
    rmSync(generatedDirectory, { recursive: true, force: true })
    for (const [file, content] of generatedFiles()) {
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, content)
    }
    const compose = readFileSync(composePath, 'utf8').replace(stampLine, `$1${themeStamp()}$2`)
    writeFileSync(composePath, compose)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) write()
