import Link from 'next/link'

export type BackLink = { href: string; label: string }

export function backLinkTo({ href, label }: BackLink) {
    return <Link href={href}>{label}</Link>
}
