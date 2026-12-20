import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator } from 'react-native'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Screen } from '@/components/Screen'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'
import type { Employee } from '@/api/deviceApi'

type Step = { name: 'checking' } | { name: 'confirmingSwitch'; employee: Employee } | { name: 'binding' } | { name: 'failed'; message: string }

function fullName({ firstName, lastName }: Employee) {
    return `${firstName} ${lastName}`
}

export function LinkBinding({ linkToken }: { linkToken: string }) {
    const router = useRouter()
    const { state, lookUpLink, bindLink } = useBinding()
    const [step, setStep] = useState<Step>({ name: 'checking' })
    const hasStarted = useRef(false)
    const isLoading = state.status === 'loading'
    const currentDevice = state.status === 'bound' ? state.device : undefined

    async function bind(employee: Employee) {
        setStep({ name: 'binding' })
        const outcome = await bindLink(linkToken, employee)
        if (outcome.ok) {
            router.replace('/')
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
                setStep({ name: 'confirmingSwitch', employee: lookup.employee })
            } else {
                await bind(lookup.employee)
            }
        })()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- läuft einmal, sobald der Zustand geladen ist
    }, [isLoading])

    return (
        <Screen>
            {(step.name === 'checking' || step.name === 'binding') && (
                <>
                    <ActivityIndicator />
                    <Text variant="muted">Gerät wird verbunden …</Text>
                </>
            )}
            {step.name === 'failed' && (
                <>
                    <Text variant="h2">Das Gerät ist nicht verbunden</Text>
                    <Text>{step.message}</Text>
                    <Button onPress={() => router.replace('/')}>
                        <Text>Zurück</Text>
                    </Button>
                </>
            )}
            {step.name === 'confirmingSwitch' && currentDevice !== undefined && (
                <ConfirmDialog
                    visible
                    title={`Gerät auf ${fullName(step.employee)} umstellen?`}
                    message={`Dieses Gerät gehört bisher zu ${fullName(currentDevice)}. Danach zeigt es nur noch die Termine von ${fullName(step.employee)}.`}
                    confirmLabel="Umstellen"
                    cancelLabel="Abbrechen"
                    onConfirm={() => void bind(step.employee)}
                    onCancel={() => router.replace('/')}
                />
            )}
        </Screen>
    )
}
