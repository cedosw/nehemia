import type { Decorator, Preview } from '@storybook/react-vite'
import './preview.css'

const withTheme: Decorator = (Story, { globals }) => {
    document.documentElement.dataset.theme = globals.theme
    return <Story />
}

const preview: Preview = {
    decorators: [withTheme],
    globalTypes: {
        theme: {
            description: 'Theme',
            toolbar: {
                title: 'Theme',
                icon: 'mirror',
                items: [
                    { value: 'light', title: 'Hell' },
                    { value: 'dark', title: 'Dunkel' },
                ],
                dynamicTitle: true,
            },
        },
    },
    initialGlobals: { theme: 'light' },
    parameters: { layout: 'fullscreen' },
}

export default preview
