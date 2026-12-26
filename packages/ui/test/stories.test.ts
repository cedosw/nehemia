// @vitest-environment node
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function namesIn(folder: string, suffix: string) {
    return readdirSync(new URL(folder, import.meta.url))
        .filter((file) => file.endsWith(suffix))
        .map((file) => file.slice(0, -suffix.length))
        .sort()
}

describe('Storybook', () => {
    it.each(['', 'ui/'])('hat eine Story je Baustein in components/%s', (folder) => {
        expect(namesIn(`../stories/${folder}`, '.stories.tsx')).toEqual(namesIn(`../src/components/${folder}`, '.tsx'))
    })
})
