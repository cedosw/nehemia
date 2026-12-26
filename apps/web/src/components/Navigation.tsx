'use client'

import { Menu, SunMoon, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { accountPagePath } from '@/auth/accountActions'
import { Button } from '@repo/ui/components/ui/button'
import {
    NavigationMenu,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    navigationMenuTriggerStyle,
} from '@repo/ui/components/ui/navigation-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/ui/popover'
import { cn } from '@repo/ui/lib/utils'
import { Logo } from '@repo/ui/components/Logo'
import type { Theme } from '@repo/ui/components/ThemeChoice'
import { Darstellungswahl } from './Darstellungswahl'
import { overviewPages } from './overviewPages'

const links = Object.values(overviewPages)

type Props = { userName: string; theme: Theme; signOutAction: () => Promise<void> }

function useIsCurrentPage() {
    const pathname = usePathname()
    return (href: string) => pathname === href || Boolean(pathname?.startsWith(`${href}/`))
}

function SignOutButton({ signOutAction, className }: { signOutAction: () => Promise<void>; className?: string }) {
    return (
        <form action={signOutAction}>
            <Button type="submit" variant="outline" className={className}>
                Abmelden
            </Button>
        </form>
    )
}

function ThemeMenu({ theme }: { theme: Theme }) {
    return (
        <Popover>
            <PopoverTrigger render={<Button variant="ghost" className="size-11" aria-label="Darstellung" />}>
                <SunMoon className="size-6" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" aria-label="Darstellung" className="w-auto">
                <Darstellungswahl initialTheme={theme} optionsClassName="flex-col items-stretch" />
            </PopoverContent>
        </Popover>
    )
}

function MobileMenu({ userName, theme, signOutAction }: Props) {
    const [isOpen, setIsOpen] = useState(false)
    const isCurrentPage = useIsCurrentPage()
    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger render={<Button variant="ghost" className="ml-auto size-11 md:hidden" aria-label="Menü" />}>
                {isOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
            </PopoverTrigger>
            <PopoverContent align="end" aria-label="Menü" className="max-h-(--available-height) w-64 overflow-y-auto md:hidden">
                <nav aria-label="Hauptnavigation">
                    <ul>
                        {links.map(({ href, label }) => (
                            <li key={href}>
                                <Link
                                    href={href}
                                    aria-current={isCurrentPage(href) ? 'page' : undefined}
                                    className="flex h-11 items-center rounded-full px-4 font-medium hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
                                    onClick={() => setIsOpen(false)}
                                >
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="border-t border-border px-3 pt-2">
                    <Darstellungswahl initialTheme={theme} />
                </div>
                <div className="space-y-2 border-t border-border pt-2">
                    <p className="px-3 text-muted-foreground">{userName}</p>
                    <Link
                        href={accountPagePath}
                        aria-current={isCurrentPage(accountPagePath) ? 'page' : undefined}
                        className="flex h-11 items-center rounded-full px-4 font-medium hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
                        onClick={() => setIsOpen(false)}
                    >
                        Mein Zugang
                    </Link>
                    <SignOutButton signOutAction={signOutAction} className="h-11 w-full" />
                </div>
            </PopoverContent>
        </Popover>
    )
}

export function Navigation({ userName, theme, signOutAction }: Props) {
    const isCurrentPage = useIsCurrentPage()
    return (
        <header className="bg-card">
            <div className="mx-auto flex max-w-(--page-width) flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
                <Logo className="text-logo" />
                <MobileMenu userName={userName} theme={theme} signOutAction={signOutAction} />
                <NavigationMenu aria-label="Hauptnavigation" className="hidden flex-none md:flex">
                    <NavigationMenuList className="flex-wrap gap-1">
                        {links.map(({ href, label }) => {
                            const isActive = isCurrentPage(href)
                            return (
                                <NavigationMenuItem key={href}>
                                    <NavigationMenuLink
                                        active={isActive}
                                        aria-current={isActive ? 'page' : undefined}
                                        render={<Link href={href} />}
                                        className={cn(
                                            navigationMenuTriggerStyle(),
                                            'h-11 rounded-full px-4 text-base aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-accent-foreground data-active:bg-accent data-active:hover:bg-accent data-active:focus:bg-accent'
                                        )}
                                    >
                                        {label}
                                    </NavigationMenuLink>
                                </NavigationMenuItem>
                            )
                        })}
                    </NavigationMenuList>
                </NavigationMenu>
                <div className="ml-auto hidden items-center gap-3 md:flex">
                    <Link
                        href={accountPagePath}
                        aria-label={`${userName}, Mein Zugang`}
                        aria-current={isCurrentPage(accountPagePath) ? 'page' : undefined}
                        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline aria-[current=page]:underline"
                    >
                        {userName}
                    </Link>
                    <ThemeMenu theme={theme} />
                    <SignOutButton signOutAction={signOutAction} />
                </div>
            </div>
        </header>
    )
}
