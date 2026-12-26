import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator } from 'react-native'
import type { MeModel } from '@repo/api-client'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { BackButton, Page, PageHeader, PageTitle } from '@/components/Page'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'
import { notificationPermission } from '@/notifications/permission'

type Step = { name: 'checking' } | { name: 'confirmingSwitch'; person: MeModel } | { name: 'binding' } | { name: 'failed'; message: string }

function fullName({ firstName, lastName }: MeModel) {
    return `${firstName} ${lastName}`
}

export function LinkBinding({ linkToken }: { linkToken: string }) {
    const router = useRouter()
    const { state, lookUpLink, bindLink } = useBinding()
    const [step, setStep] = useState<Step>({ name: 'checking' })
    const hasStarted = useRef(false)
    const isLoading = state.status === 'loading'
    const currentDevice = state.status === 'bound' ? state.device : undefined

    async function bind(person: MeModel) {
        setStep({ name: 'binding' })
        const outcome = await bindLink(linkToken, person)
        if (outcome.ok) {
            const permission = await notificationPermission().catch(() => undefined)
            router.replace(permission === 'askable' ? '/benachrichtigungen' : '/')
        } else {
            setStep({ name: 'failed', message: outcome.message })
        }
    }

    useEffect(() => {
        if (isLoading || hasStarted.current) return
        hasStarted.current = true
        void (async () => {
            const lookup = await lookUpLink(linkToken)
            if (!lookup.ok) {
                setStep({ name: 'failed', message: lookup.message })
            } else if (currentDevice !== undefined) {
                setStep({ name: 'confirmingSwitch', person: lookup.person })
            } else {
                await bind(lookup.person)
            }
        })()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- läuft einmal, sobald der Zustand geladen ist
    }, [isLoading])

    return (
        <Page
            header={
                <PageHeader>
                    {/* Während des Verbindens gibt es keinen Rückweg, weil das Binden trotzdem weiterliefe */}
                    {step.name === 'failed' && <BackButton onPress={() => router.replace('/')} />}
                    <PageTitle>Gerät verbinden</PageTitle>
                </PageHeader>
            }
        >
            {(step.name === 'checking' || step.name === 'binding') && (
                <>
                    <ActivityIndicator />
                    <Text variant="muted">Gerät wird verbunden …</Text>
                </>
            )}
            {step.name === 'failed' && (
                <>
                    <Text variant="h2">Das Gerät ist nicht verbunden</Text>
                    <ErrorState>{step.message}</ErrorState>
                </>
            )}
            {step.name === 'confirmingSwitch' && currentDevice !== undefined && (
                <ConfirmDialog
                    visible
                    title={`Gerät auf ${fullName(step.person)} umstellen?`}
                    message={`Dieses Gerät gehört bisher zu ${fullName(currentDevice)}. Danach zeigt es nur noch die Termine von ${fullName(step.person)}.`}
                    confirmLabel="Umstellen"
                    cancelLabel="Abbrechen"
                    onConfirm={() => void bind(step.person)}
                    onCancel={() => router.replace('/')}
                />
            )}
        </Page>
    )
}
