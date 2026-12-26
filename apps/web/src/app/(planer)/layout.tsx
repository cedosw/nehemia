import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Navigation } from '@/components/Navigation'
import { currentTheme } from '@/theme/currentTheme'
import { abmelden } from './abmelden'

export default async function PlanerLayout({ children }: LayoutProps<'/'>) {
    const session = await auth()
    if (!session || session.error) {
        redirect('/anmelden')
    }
    const userName = session.user?.name ?? session.user?.email ?? ''
    return (
        <div className="contents has-data-narrow-page:[--page-width:72rem]">
            <Navigation userName={userName} theme={await currentTheme()} signOutAction={abmelden} />
            <main className="w-full flex-1">{children}</main>
        </div>
    )
}
