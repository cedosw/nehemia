import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@repo/ui/components/ui/card'

const meta = { title: 'shadcn/Card', component: Card } satisfies Meta<typeof Card>

export default meta

export const Standard: StoryObj<typeof meta> = {
    render: () => (
        <div className="max-w-md p-4">
            <Card>
                <CardHeader>
                    <CardTitle>Musik</CardTitle>
                    <CardDescription>Drei Rollen</CardDescription>
                </CardHeader>
                <CardContent>Piano, Gesang, Schlagzeug</CardContent>
                <CardFooter>Zuletzt geändert am So., 3. Mai 2026</CardFooter>
            </Card>
        </div>
    ),
}

export const Hervorgehoben: StoryObj<typeof meta> = {
    render: () => (
        <div className="max-w-md p-4">
            <Card highlighted>
                <CardContent>So., 3. Mai 2026, noch offen</CardContent>
            </Card>
        </div>
    ),
}
