const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const themeCss = readFileSync(join(__dirname, 'theme.css'), 'utf8')
const hexColor = '(#[0-9a-fA-F]{3,8})'

function tokenColor(tokenName) {
    const declaration = new RegExp(`^\\s*--${tokenName}:\\s*light-dark\\(\\s*${hexColor}\\s*,\\s*${hexColor}\\s*\\)\\s*;`, 'm').exec(themeCss)
    if (declaration === null) {
        throw new Error(`Token --${tokenName} ist in theme.css nicht als Hex-Farbe für hell und dunkel definiert`)
    }
    return { light: declaration[1], dark: declaration[2] }
}

module.exports = { tokenColor }
