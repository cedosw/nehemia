import { Modal, View } from 'react-native'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/ui/text'

type ConfirmDialogProps = {
    visible: boolean
    title: string
    message: string
    confirmLabel: string
    cancelLabel: string
    isBusy?: boolean
    onConfirm: () => void
    onCancel: () => void
}

export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel, isBusy = false, onConfirm, onCancel }: ConfirmDialogProps) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
            <View className="flex-1 items-center justify-center bg-foreground/50 p-6 dark:bg-background/80">
                <Card className="w-full max-w-md gap-4">
                    <Text variant="h2">{title}</Text>
                    <Text>{message}</Text>
                    <View className="gap-2">
                        <Button onPress={onConfirm} disabled={isBusy}>
                            <Text>{confirmLabel}</Text>
                        </Button>
                        <Button variant="outline" onPress={onCancel} disabled={isBusy}>
                            <Text>{cancelLabel}</Text>
                        </Button>
                    </View>
                </Card>
            </View>
        </Modal>
    )
}
