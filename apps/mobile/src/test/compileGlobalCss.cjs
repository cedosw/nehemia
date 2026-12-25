const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const postcss = require('postcss')
const tailwindcss = require('@tailwindcss/postcss')
const { compile } = require('react-native-css/compiler')
const { transformer } = require('../../metro.config')

const globalCss = resolve('global.css')

async function compileGlobalCss() {
    const { css } = await postcss([tailwindcss()]).process(readFileSync(globalCss, 'utf8'), { from: globalCss })
    process.stdout.write(JSON.stringify(compile(css, { inlineRem: transformer.reactNativeCSS.inlineRem }).stylesheet()))
}

void compileGlobalCss()
