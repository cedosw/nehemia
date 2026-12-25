// Die Web-App braucht favicon.ico als Datei, weil Healthcheck und Prüfungen im Betrieb sie abrufen.
// Aufruf: pnpm --filter @repo/design-tokens keycloak-theme
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tokenColor } from './tokenColor.cjs'

const packageDirectory = dirname(fileURLToPath(import.meta.url))
export const faviconPath = join(packageDirectory, '../../apps/web/src/app/favicon.ico')

const { gateSmall } = JSON.parse(readFileSync(join(packageDirectory, 'drawings.json'), 'utf8'))
const sizes = [16, 32, 48]
const samplesPerPixelEdge = 8

const rgbOf = (token) => [1, 3, 5].map((start) => parseInt(tokenColor(token).light.slice(start, start + 2), 16))

const isLeftOfLine = (from, to, point) =>
    (to[0] - from[0]) * (point[1] - from[1]) - (to[1] - from[1]) * (point[0] - from[0]) < 0

// Ein Torstein ist als "M A L A Z" um den Ursprung notiert: äußerer Bogen, Fuge, innerer Bogen.
function archCovers(path) {
    if (!/^M[^A-Z]+A[^A-Z]+L[^A-Z]+A[^A-Z]+Z$/.test(path)) throw new Error(`Torstein nicht als "M A L A Z" notiert: ${path}`)
    const numbers = path.match(/-?\d+(\.\d+)?/g).map(Number)
    const outerStart = numbers.slice(0, 2)
    const outerRadius = numbers[2]
    const outerEnd = numbers.slice(7, 9)
    const innerEnd = numbers.slice(9, 11)
    const innerRadius = numbers[11]
    const innerStart = numbers.slice(16, 18)

    return (point) => {
        const squared = point[0] ** 2 + point[1] ** 2
        return (
            squared >= innerRadius ** 2 &&
            squared <= outerRadius ** 2 &&
            isLeftOfLine(innerStart, outerStart, point) &&
            !isLeftOfLine(innerEnd, outerEnd, point)
        )
    }
}

const rectCovers =
    ({ x, y, width, height }) =>
    (point) =>
        point[0] >= x && point[0] < x + width && point[1] >= y && point[1] < y + height

const shapes = [
    ...gateSmall.arches.map((arch) => ({ covers: archCovers(arch.d), color: rgbOf(arch.color) })),
    ...gateSmall.rects.map((rect) => ({ covers: rectCovers(rect), color: rgbOf(rect.color) })),
]

function pixel(column, row, size) {
    const [left, top, width] = gateSmall.viewBox.split(' ').map(Number)
    const unitsPerPixel = width / size
    const sum = [0, 0, 0]
    let covered = 0
    for (let sampleRow = 0; sampleRow < samplesPerPixelEdge; sampleRow++) {
        for (let sampleColumn = 0; sampleColumn < samplesPerPixelEdge; sampleColumn++) {
            const point = [
                left + (column + (sampleColumn + 0.5) / samplesPerPixelEdge) * unitsPerPixel,
                top + (row + (sampleRow + 0.5) / samplesPerPixelEdge) * unitsPerPixel,
            ]
            const shape = shapes.find(({ covers }) => covers(point))
            if (!shape) continue
            covered++
            shape.color.forEach((channel, index) => (sum[index] += channel))
        }
    }
    if (!covered) return [0, 0, 0, 0]
    const [red, green, blue] = sum.map((channel) => Math.round(channel / covered))
    return [blue, green, red, Math.round((255 * covered) / samplesPerPixelEdge ** 2)]
}

// Bitmap statt PNG, weil dessen Kompression je nach Node-Version andere Bytes ergäbe.
function bitmap(size) {
    const header = Buffer.alloc(40)
    header.writeUInt32LE(40, 0)
    header.writeInt32LE(size, 4)
    header.writeInt32LE(2 * size, 8)
    header.writeUInt16LE(1, 12)
    header.writeUInt16LE(32, 14)
    const bottomUp = Array.from({ length: size }, (_, index) => size - 1 - index)
    const pixels = Buffer.from(bottomUp.flatMap((row) => Array.from({ length: size }, (_, column) => pixel(column, row, size)).flat()))
    const unusedMask = Buffer.alloc(Math.ceil(size / 32) * 4 * size)

    return Buffer.concat([header, pixels, unusedMask])
}

export function favicon() {
    const images = sizes.map(bitmap)
    const header = Buffer.alloc(6 + 16 * sizes.length)
    header.writeUInt16LE(1, 2)
    header.writeUInt16LE(sizes.length, 4)
    let offset = header.length
    sizes.forEach((size, index) => {
        const entry = 6 + 16 * index
        header.writeUInt8(size, entry)
        header.writeUInt8(size, entry + 1)
        header.writeUInt16LE(1, entry + 4)
        header.writeUInt16LE(32, entry + 6)
        header.writeUInt32LE(images[index].length, entry + 8)
        header.writeUInt32LE(offset, entry + 12)
        offset += images[index].length
    })

    return Buffer.concat([header, ...images])
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(faviconPath, favicon())
