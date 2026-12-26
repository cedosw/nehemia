import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageContent } from '@repo/ui/components/PageContent'

const meta = { title: 'Bausteine/PageContent', component: PageContent } satisfies Meta<typeof PageContent>

export default meta

export const Standard: StoryObj<typeof meta> = {
    render: () => (
        <PageContent>
            <p>Inhalt unter dem Seitenkopf</p>
        </PageContent>
    ),
}
