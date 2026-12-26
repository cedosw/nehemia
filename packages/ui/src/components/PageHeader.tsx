import { ChevronLeft } from 'lucide-react'
import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { CityWall } from './CityWall'
import { Logo } from './Logo'

type LinkElement = ReactElement<{ className?: string; children?: ReactNode; 'aria-label'?: string }>

type WideProps = {
    variant?: 'wide'
    title: ReactNode
    backLink?: LinkElement
    subtitle?: ReactNode
    actions?: ReactNode
}

type CompactProps = {
    variant: 'compact'
    title: ReactNode
    homeLink?: LinkElement
    subtitle?: ReactNode
}

export function PageHeader(props: WideProps | CompactProps) {
    return props.variant === 'compact' ? <CompactPageHeader {...props} /> : <WidePageHeader {...props} />
}

function WidePageHeader({ title, backLink, subtitle, actions }: WideProps) {
    return (
        <div data-slot="page-header" className="relative overflow-hidden bg-saarwasser">
            <CityWall fillsHeight className="inset-y-0 right-0 hidden h-full w-[325px] opacity-90 min-[820px]:block" />
            <div className="relative mx-auto flex min-h-44 w-full max-w-(--page-width) flex-col items-start justify-center gap-4 px-4 py-7">
                {backLink &&
                    cloneElement(backLink, {
                        className: cn('-my-3 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-primary underline-offset-4 hover:underline', backLink.props.className),
                        children: (
                            <>
                                <ChevronLeft aria-hidden="true" className="size-4" />
                                {backLink.props.children}
                            </>
                        ),
                    })}
                <div className="max-w-2xl space-y-1.5 min-[820px]:max-w-[min(42rem,calc(100%-19rem))]">
                    <h1 className="text-[clamp(1.5rem,7.2vw,2.25rem)] leading-tight tracking-[-0.02em] hyphens-auto">{title}</h1>
                    {subtitle}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
        </div>
    )
}

function CompactPageHeader({ title, homeLink, subtitle }: CompactProps) {
    const logo = <Logo className="text-[26px]" />
    return (
        <div data-slot="page-header" className="relative overflow-hidden rounded-b-[28px] bg-saarwasser">
            <CityWall className="top-0 right-0 h-[118px] w-[218px] opacity-75" />
            <div className="relative mx-auto flex w-full max-w-(--page-width) flex-col items-start gap-3.5 px-4 pt-6 pb-7">
                {homeLink
                    ? cloneElement(homeLink, {
                          'aria-label': 'nehemia, zurück zur Übersicht',
                          className: cn('inline-flex min-h-11 items-center -my-2', homeLink.props.className),
                          children: logo,
                      })
                    : logo}
                <h1 className="mt-13 text-3xl leading-tight tracking-[-0.02em] hyphens-auto">{title}</h1>
                {subtitle}
            </div>
        </div>
    )
}
