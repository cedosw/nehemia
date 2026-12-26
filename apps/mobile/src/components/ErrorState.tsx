import { useEffect } from 'react'
import { AccessibilityInfo } from 'react-native'
import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'

export function ErrorState({ children, onRetry }: { children: string; onRetry?: () => void }) {
    // Die Rolle alert sagt in React Native nichts an, und Live-Regionen gibt es nur unter Android
    useEffect(() => {
        AccessibilityInfo.announceForAccessibility(children)
    }, [children])

    return (
        <Notice variant="fehler">
            <Text>{children}</Text>
            {onRetry && (
                <Button variant="outline" onPress={onRetry}>
                    <Text>Erneut versuchen</Text>
                </Button>
            )}
        </Notice>
    )
}
