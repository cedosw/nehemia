import type { ReactNode } from 'react'
import { Card, CardContent } from '@repo/ui/components/ui/card'
import { WallBackdrop } from './WallBackdrop'

export function BoxFrame({ children }: { children: ReactNode }) {
    return (
        <WallBackdrop data-slot="box-frame" className="justify-center px-4 py-6">
            {/* So breit wie der Inhalt im Tor in voller Größe: 300 px, ab sm 336 px, dazu Innenabstand und Rand der Karte. */}
            <main className="w-full max-w-[334px] sm:max-w-[370px] md:max-w-[386px]">
                <Card>
                    <CardContent>{children}</CardContent>
                </Card>
            </main>
        </WallBackdrop>
    )
}
