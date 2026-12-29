import { ErrorState } from '@repo/ui/components/ErrorState'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { Button } from '@repo/ui/components/ui/button'

export default function AnmeldungFehlgeschlagenPage() {
    return (
        <main className="w-full [--page-width:36rem]">
            <PageHeader variant="compact" title="Anmeldung" />
            <PageContent className="space-y-4">
                <ErrorState>Die Anmeldung hat nicht geklappt.</ErrorState>
                {/* Kein next/link: Das Vorladen würde schon eine Anmeldung beginnen. */}
                <Button nativeButton={false} render={<a href="/anmelden" />}>
                    Erneut anmelden
                </Button>
            </PageContent>
        </main>
    )
}
