import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { Page, PageHeader, PageTitle } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { useBinding } from '@/binding/BindingProvider'
import { askForNotifications } from '@/notifications/reportPushState'

export function NotificationPermissionScreen() {
    const router = useRouter()
    const { state } = useBinding()
    const [isAsking, setIsAsking] = useState(false)

    if (state.status === 'loading') return null
    if (state.status !== 'bound') return <Redirect href="/" />

    async function ask(deviceToken: string) {
        setIsAsking(true)
        await askForNotifications(deviceToken)
        router.replace('/')
    }

    const { deviceToken } = state.device
    return (
        <Page
            header={
                <PageHeader>
                    <PageTitle className="mt-8">Damit du an Abfragen erinnert wirst</PageTitle>
                    <Text>Nehemia benachrichtigt dich, wenn es eine neue Abfrage gibt, und erinnert dich vor der Frist. Dafür fragt dein Handy jetzt, ob Nehemia das darf.</Text>
                </PageHeader>
            }
        >
            <Button disabled={isAsking} onPress={() => void ask(deviceToken)}>
                <Text>Weiter</Text>
            </Button>
        </Page>
    )
}
