import type { Meta, StoryObj } from '@storybook/react-vite'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, navigationMenuTriggerStyle } from '@repo/ui/components/ui/navigation-menu'

const meta = { title: 'shadcn/NavigationMenu', component: NavigationMenu } satisfies Meta<typeof NavigationMenu>

export default meta

export const Hauptnavigation: StoryObj<typeof meta> = {
    render: () => (
        <div className="bg-card p-4">
            <NavigationMenu aria-label="Hauptnavigation">
                <NavigationMenuList className="gap-1">
                    {['Abfragen', 'Veranstaltungen', 'Personen'].map((label) => (
                        <NavigationMenuItem key={label}>
                            <NavigationMenuLink href="#" active={label === 'Personen'} className={navigationMenuTriggerStyle()}>
                                {label}
                            </NavigationMenuLink>
                        </NavigationMenuItem>
                    ))}
                </NavigationMenuList>
            </NavigationMenu>
        </div>
    ),
}
