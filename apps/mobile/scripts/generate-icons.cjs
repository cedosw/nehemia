/* global __dirname, Buffer */
const { join } = require('node:path')
const sharp = require('sharp')
const drawings = require('@repo/design-tokens/drawings')
const { tokenColor } = require('@repo/design-tokens/tokenColor')

const size = 1024
const assets = join(__dirname, '../assets')
const light = (token) => tokenColor(token).light
const dark = (token) => tokenColor(token).dark

function gate({ scale, colorOfArch, colorOfRect }) {
    const arches = drawings.gate.arches.map((arch, index) => `<path d="${arch.d}" fill="${colorOfArch(arch, index)}"/>`)
    const rects = drawings.gate.rects.map(
        ({ x, y, width, height, color }, index) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${colorOfRect(color, index)}"/>`
    )
    return `<g transform="translate(${size / 2} ${size / 2}) scale(${scale})">${[...arches, ...rects].join('')}</g>`
}

function themedGate(scale, colorOf) {
    return gate({ scale, colorOfArch: (arch) => colorOf(arch.color), colorOfRect: colorOf })
}

// In der Reihenfolge der Steine in drawings.gate: Bogen von rechts nach links, dann linker und rechter Pfeiler
const pastelArchTokens = ['saarwasser', 'linde', 'sandstein', 'linde', 'saarwasser']
const pastelRectTokens = ['saarwasser', 'ocker', 'ocker', 'saarwasser']

function pastelGate(scale) {
    return gate({ scale, colorOfArch: (_, index) => light(pastelArchTokens[index]), colorOfRect: (_, index) => light(pastelRectTokens[index]) })
}

function render(fileName, content, background) {
    const backdrop = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${backdrop}${content}</svg>`
    const image = sharp(Buffer.from(svg))
    // Apple nimmt als App-Icon keine Bilder mit Alphakanal an
    return (background ? image.removeAlpha() : image).png().toFile(join(assets, fileName))
}

// Android schneidet Adaptive Icons und den Splash ab Android 12 rund zu, das Tor bleibt deshalb im inneren Kreis
const iconScale = 3.44
const adaptiveScale = 2.2
const splashScale = 3.6

Promise.all([
    render('icon.png', themedGate(iconScale, light), light('saarwasser')),
    render('icon-dark.png', pastelGate(iconScale), light('primary')),
    render('adaptive-icon.png', themedGate(adaptiveScale, light)),
    render('splash-icon.png', themedGate(splashScale, light)),
    render('splash-icon-dark.png', themedGate(splashScale, dark)),
])
