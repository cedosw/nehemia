import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icons'
import { Text } from '@/components/ui/text'

export function ListCard({ title, onPress, children }: { title: string; onPress: () => void; children?: ReactNode }) {
    return (
        <Pressable role="link" aria-label={title} onPress={onPress}>
            <Card className="flex-row items-center">
                <View className="flex-1 gap-1">
                    <Text variant="h2">{title}</Text>
                    {children}
                </View>
                <Icon name="chevronRight" className="stroke-primary" />
            </Card>
        </Pressable>
    )
}
