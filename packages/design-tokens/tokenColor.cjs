const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const themeCss = readFileSync(join(__dirname, 'theme.css'), 'utf8')

function tokenColor(tokenName) {
    const declaration = new RegExp(`^\\s*--${tokenName}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`, 'm').exec(themeCss)
    if (declaration === null) {
        throw new Error(`Token --${tokenName} ist in theme.css nicht als Hex-Farbe definiert`)
    }
    return declaration[1]
}

module.exports = { tokenColor }
