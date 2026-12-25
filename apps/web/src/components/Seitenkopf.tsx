import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from './Logo'
import { Stadtmauer } from './Stadtmauer'

export type BackLink = { href: string; label: string }

type Props = {
    title: ReactNode
    backLink?: BackLink
    subtitle?: ReactNode
    actions?: ReactNode
}

export function Seitenkopf({ title, backLink, subtitle, actions }: Props) {
    return (
        <div data-slot="seitenkopf" className="relative overflow-hidden bg-saarwasser">
            <Stadtmauer fillsHeight className="inset-y-0 right-0 hidden h-full w-[325px] opacity-90 min-[820px]:block" />
            <div className="relative mx-auto flex min-h-44 w-full max-w-(--page-width) flex-col items-start justify-center gap-4 px-4 py-7">
                {backLink && (
                    <Link href={backLink.href} className="-my-3 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-primary underline-offset-4 hover:underline">
                        <ChevronLeft aria-hidden="true" className="size-4" />
                        {backLink.label}
                    </Link>
                )}
                <div className="max-w-2xl space-y-1.5 min-[820px]:max-w-[min(42rem,calc(100%-19rem))]">
                    <h1 className="text-[clamp(1.5rem,7.2vw,2.25rem)] leading-tight tracking-[-0.02em] hyphens-auto">{title}</h1>
                    {subtitle}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
        </div>
    )
}

export function LinkSeitenkopf({ title, homeHref, subtitle }: { title: ReactNode; homeHref?: string; subtitle?: ReactNode }) {
    const logo = <Logo className="text-[26px]" />
    return (
        <div data-slot="seitenkopf" className="relative overflow-hidden rounded-b-[28px] bg-saarwasser">
            <Stadtmauer className="top-0 right-0 h-[118px] w-[218px] opacity-75" />
            <div className="relative mx-auto flex w-full max-w-(--page-width) flex-col items-start gap-3.5 px-4 pt-6 pb-7">
                {homeHref ? (
                    <Link href={homeHref} aria-label="nehemia, zurück zur Übersicht" className="inline-flex min-h-11 items-center -my-2">
                        {logo}
                    </Link>
                ) : (
                    logo
                )}
                <h1 className="mt-13 text-3xl leading-tight tracking-[-0.02em] hyphens-auto">{title}</h1>
                {subtitle}
            </div>
        </div>
    )
}
