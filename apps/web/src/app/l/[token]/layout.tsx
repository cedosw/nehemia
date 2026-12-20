import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Deine Verfügbarkeit',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
}

export default function PersoenlicherLinkLayout({ children }: LayoutProps<'/l/[token]'>) {
    return <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">{children}</main>
}
