'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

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
            <nav aria-label="Hauptnavigation" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
                <span className="font-heading text-lg font-semibold">Nehemia</span>
                <ul className="flex flex-wrap gap-1">
                    {links.map(({ href, label }) => {
                        const isActive = pathname === href || pathname?.startsWith(`${href}/`)
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={cn('rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-muted', isActive && 'bg-accent text-accent-foreground')}
                                >
                                    {label}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
                <div className="ml-auto flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">{userName}</span>
                    <form action={signOutAction}>
                        <Button type="submit" variant="outline">
                            Abmelden
                        </Button>
                    </form>
                </div>
            </nav>
        </header>
    )
}
