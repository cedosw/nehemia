import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { ErrorState } from '@/components/ErrorState'
import { BackButton, Page, PageHeader, PageTitle } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { notALinkMessage, personalLinkToken } from '@/binding/personalLink'

export function ScanScreen() {
    const router = useRouter()
    const [permission, requestPermission] = useCameraPermissions()
    const [problem, setProblem] = useState<string>()

    function handleScanned(text: string) {
        const token = personalLinkToken(text)
        if (token === undefined) {
            setProblem(notALinkMessage)
            return
        }
        router.replace(`/l/${token}`)
    }

    return (
        <Page
            header={
                <PageHeader>
                    <BackButton onPress={() => router.back()} />
                    <PageTitle>QR-Code scannen</PageTitle>
                </PageHeader>
            }
        >
            {permission?.granted === true ? (
                <>
                    <View className="aspect-square w-full overflow-hidden rounded-xl">
                        <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => handleScanned(data)} />
                    </View>
                    {problem !== undefined && <ErrorState>{problem}</ErrorState>}
                </>
            ) : (
                <>
                    <Text>Zum Scannen braucht Nehemia Zugriff auf die Kamera.</Text>
                    <Button onPress={() => void requestPermission()}>
                        <Text>Kamera erlauben</Text>
                    </Button>
                </>
            )}
        </Page>
    )
}
