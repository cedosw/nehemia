import { View } from 'react-native'

export function LoadingState({ label = 'Wird geladen …' }: { label?: string }) {
    return <View accessible role="status" aria-label={label} className="min-h-44" />
}
