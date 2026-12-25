import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Deine Verfügbarkeit',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
}

export default function PersoenlicherLinkLayout({ children }: LayoutProps<'/l/[token]'>) {
    return <main className="w-full [--page-width:36rem]">{children}</main>
}
