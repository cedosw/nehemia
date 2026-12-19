'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
    NavigationMenu,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'

const links = [
    { href: '/abfragen', label: 'Abfragen' },
    { href: '/veranstaltungen', label: 'Veranstaltungen' },
    { href: '/personen', label: 'Personen' },
    { href: '/bereiche', label: 'Bereiche' },
]

export function Navigation({ userName, signOutAction }: { userName: string; signOutAction: () => Promise<void> }) {
    const pathname = usePathname()
    return (
        <header className="border-b border-border bg-card">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
                <span className="text-lg font-semibold">Nehemia</span>
                <NavigationMenu aria-label="Hauptnavigation" className="flex-none">
                    <NavigationMenuList className="flex-wrap gap-1">
                        {links.map(({ href, label }) => {
                            const isActive = pathname === href || pathname?.startsWith(`${href}/`)
                            return (
                                <NavigationMenuItem key={href}>
                                    <NavigationMenuLink
                                        active={isActive}
                                        aria-current={isActive ? 'page' : undefined}
                                        render={<Link href={href} />}
                                        className={navigationMenuTriggerStyle()}
                                    >
                                        {label}
                                    </NavigationMenuLink>
                                </NavigationMenuItem>
                            )
                        })}
                    </NavigationMenuList>
                </NavigationMenu>
                <div className="ml-auto flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">{userName}</span>
                    <form action={signOutAction}>
                        <Button type="submit" variant="outline">
                            Abmelden
                        </Button>
                    </form>
                </div>
            </div>
        </header>
    )
}
