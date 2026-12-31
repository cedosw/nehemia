import { ChevronLeft } from 'lucide-react'
import { cloneElement, type ReactElement, type ReactNode, type Ref } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { CityWall } from './CityWall'
import { Logo } from './Logo'

type LinkElement = ReactElement<{ className?: string; children?: ReactNode; 'aria-label'?: string }>

type WideProps = {
    variant?: 'wide'
    title: ReactNode
    titleRef?: Ref<HTMLHeadingElement>
    backLink?: LinkElement
    subtitle?: ReactNode
    actions?: ReactNode
    toolbar?: { leading: ReactNode; trailing: ReactNode }
}

type CompactProps = {
    variant: 'compact'
    title: ReactNode
    homeLink?: LinkElement
    backLink?: LinkElement
    subtitle?: ReactNode
}

export function PageHeader(props: WideProps | CompactProps) {
    return props.variant === 'compact' ? <CompactPageHeader {...props} /> : <WidePageHeader {...props} />
}

function BackLink({ link }: { link: LinkElement }) {
    return cloneElement(link, {
        className: cn('-my-3 inline-flex min-h-11 items-center gap-1 text-base font-medium text-primary underline-offset-4 hover:underline', link.props.className),
        children: (
            <>
                <ChevronLeft aria-hidden="true" className="size-4" />
                {link.props.children}
            </>
        ),
    })
}

function ToolbarPageHeader({ title, titleRef, toolbar }: WideProps & { toolbar: NonNullable<WideProps['toolbar']> }) {
    return (
        <div data-slot="page-header" className="relative overflow-hidden bg-saarwasser">
            <CityWall fillsHeight className="inset-y-0 right-0 hidden h-full w-[325px] opacity-90 min-[1100px]:block" />
            <div className="relative mx-auto flex min-h-26 w-full max-w-(--page-width) flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 md:px-6 min-[1100px]:pr-52">
                <div className="order-2 flex items-center gap-2 md:order-1">{toolbar.leading}</div>
                <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className="order-1 min-w-0 flex-1 text-3xl leading-tight tracking-[-0.02em] hyphens-auto md:order-2">
                    {title}
                </h1>
                <div className="order-3 flex w-full flex-wrap items-center justify-between gap-2 md:w-auto">{toolbar.trailing}</div>
            </div>
        </div>
    )
}

function WidePageHeader(props: WideProps) {
    const { title, titleRef, backLink, subtitle, actions, toolbar } = props
    if (toolbar) return <ToolbarPageHeader {...props} toolbar={toolbar} />
    return (
        <div data-slot="page-header" className="relative overflow-hidden bg-saarwasser">
            <CityWall fillsHeight className="inset-y-0 right-0 hidden h-full w-[325px] opacity-90 min-[820px]:block" />
            <div className="relative mx-auto flex min-h-44 w-full max-w-(--page-width) flex-col items-start justify-center gap-4 px-4 py-7">
                {backLink && <BackLink link={backLink} />}
                <div className="max-w-2xl space-y-1.5 min-[820px]:max-w-[min(42rem,calc(100%-19rem))]">
                    <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className="text-3xl leading-tight lg:text-4xl tracking-[-0.02em] hyphens-auto">
                        {title}
                    </h1>
                    {subtitle}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
        </div>
    )
}

function CompactPageHeader({ title, homeLink, backLink, subtitle }: CompactProps) {
    const logo = <Logo className="text-logo" />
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
                <div className={cn('flex w-full flex-col items-start gap-3.5', backLink ? 'mt-6' : 'mt-13')}>
                    {backLink && <BackLink link={backLink} />}
                    <h1 className="max-w-full text-3xl leading-tight tracking-[-0.02em] hyphens-auto lg:text-4xl">{title}</h1>
                </div>
                {subtitle}
            </div>
        </div>
    )
}
