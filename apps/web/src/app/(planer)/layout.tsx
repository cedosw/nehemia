import { auth } from '@/auth'
import { Navigation } from '@/components/Navigation'
import { abmelden } from './abmelden'

export default async function PlanerLayout({ children }: LayoutProps<'/'>) {
    const session = await auth()
    const userName = session?.user?.name ?? session?.user?.email ?? ''
    return (
        <>
            <Navigation userName={userName} signOutAction={abmelden} />
            <main className="mx-auto w-full max-w-6xl flex-1 p-4">{children}</main>
        </>
    )
}
