import type { StorybookConfig } from '@storybook/react-vite'
import tailwindcss from '@tailwindcss/vite'

const config: StorybookConfig = {
    stories: ['../stories/**/*.stories.tsx'],
    framework: '@storybook/react-vite',
    core: { disableTelemetry: true },
    typescript: { reactDocgen: false },
    viteFinal: (viteConfig) => ({ ...viteConfig, plugins: [...(viteConfig.plugins ?? []), tailwindcss()] }),
}

export default config
