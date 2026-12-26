import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { Notice } from '@/components/Notice'
import { Page, PageHeader, PageTitle } from '@/components/Page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { notALinkMessage, personalLinkToken } from '@/binding/personalLink'

export function StartScreen({ notice }: { notice?: string }) {
    const router = useRouter()
    const [isPasting, setIsPasting] = useState(false)
    const [pastedLink, setPastedLink] = useState('')
    const [linkProblem, setLinkProblem] = useState<string>()

    function bindPastedLink() {
        const token = personalLinkToken(pastedLink)
        if (token === undefined) {
            setLinkProblem(notALinkMessage)
            return
        }
        router.push(`/l/${token}`)
    }

    return (
        <Page
            header={
                <PageHeader>
                    <PageTitle className="mt-8">Willkommen</PageTitle>
                    <Text>
                        Mit der App siehst du deine Termine und trägst ein, wann du Zeit hast. Dafür verbindest du dieses Gerät mit deinem persönlichen Link, den du vom Planer
                        bekommen hast.
                    </Text>
                </PageHeader>
            }
        >
            {notice !== undefined && (
                <Notice variant="warnung">
                    <Text>{notice}</Text>
                </Notice>
            )}
            <View className="gap-2">
                <Button onPress={() => router.push('/scannen')}>
                    <Text>QR-Code scannen</Text>
                </Button>
                <Button variant="outline" onPress={() => setIsPasting(true)}>
                    <Text>Link einfügen</Text>
                </Button>
            </View>
            {isPasting && (
                <View className="gap-2">
                    <Text className="font-sans-medium text-sm">Persönlicher Link</Text>
                    <Input
                        value={pastedLink}
                        onChangeText={(text) => {
                            setPastedLink(text)
                            setLinkProblem(undefined)
                        }}
                        placeholder="Persönlichen Link hier einfügen"
                        accessibilityLabel="Persönlicher Link"
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="url"
                    />
                    {linkProblem !== undefined && <Text variant="destructive">{linkProblem}</Text>}
                    <Button variant="secondary" onPress={bindPastedLink}>
                        <Text>Mit diesem Link verbinden</Text>
                    </Button>
                </View>
            )}
        </Page>
    )
}
