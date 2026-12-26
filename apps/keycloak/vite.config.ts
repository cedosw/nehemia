import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { keycloakify } from 'keycloakify/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        keycloakify({
            themeName: 'nehemia',
            accountThemeImplementation: 'none',
            // Ein JAR für die eine Keycloak-Version, mit der es ausgeliefert wird.
            keycloakVersionTargets: { '22-to-25': false, 'all-other-versions': 'nehemia.jar' },
        }),
    ],
})
