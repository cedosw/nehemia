import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { useTheme } from '@/appearance/AppearanceProvider'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { NotificationHint } from '@/components/NotificationHint'
import { BackButton, Page, PageHeader, PageTitle } from '@/components/Page'
import { ThemeChoice } from '@/components/ThemeChoice'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'

export function SettingsScreen() {
    const router = useRouter()
    const { state, signOut } = useBinding()
    const { theme, chooseTheme } = useTheme()
    const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false)
    const [isSigningOut, setIsSigningOut] = useState(false)
    const [problem, setProblem] = useState<string>()

    if (state.status === 'loading') {
        return null
    }
    if (state.status !== 'bound') {
        return <Redirect href="/" />
    }

    async function confirmSignOut() {
        setIsSigningOut(true)
        const outcome = await signOut()
        setIsSigningOut(false)
        setIsConfirmingSignOut(false)
        if (outcome.ok) {
            router.replace('/')
        } else {
            setProblem(outcome.message)
        }
    }

    return (
        <Page
            header={
                <PageHeader>
                    <BackButton onPress={() => router.back()} />
                    <PageTitle>Einstellungen</PageTitle>
                </PageHeader>
            }
        >
            <Card>
                <Text variant="muted">Dieses Gerät gehört zu</Text>
                <Text variant="h2">
                    {state.device.firstName} {state.device.lastName}
                </Text>
            </Card>
            <NotificationHint deviceToken={state.device.deviceToken} />
            <ThemeChoice value={theme} onChange={chooseTheme} />
            {problem !== undefined && <ErrorState>{problem}</ErrorState>}
            <Button variant="outline" onPress={() => setIsConfirmingSignOut(true)}>
                <Text>Abmelden</Text>
            </Button>
            <ConfirmDialog
                visible={isConfirmingSignOut}
                title="Dieses Gerät abmelden?"
                message="Danach siehst du hier nichts mehr, bis du deinen persönlichen Link wieder öffnest."
                confirmLabel="Abmelden"
                cancelLabel="Abbrechen"
                isBusy={isSigningOut}
                onConfirm={() => void confirmSignOut()}
                onCancel={() => setIsConfirmingSignOut(false)}
            />
        </Page>
    )
}
