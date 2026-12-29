import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    resolve: { tsconfigPaths: true },
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}'],
        // next-auth importiert `next/server` ohne Dateiendung, das löst Node allein nicht auf.
        server: { deps: { inline: ['next-auth'] } },
    },
})
