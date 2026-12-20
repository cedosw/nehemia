import { useLocalSearchParams } from 'expo-router'
import { LinkBinding } from '@/components/LinkBinding'

export default function LinkRoute() {
    const { token } = useLocalSearchParams<{ token: string }>()
    return <LinkBinding linkToken={token} />
}
