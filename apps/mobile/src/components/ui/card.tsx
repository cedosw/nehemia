import { View, type ViewProps } from 'react-native'
import { cn } from '@/lib/utils'

function Card({ className, ...props }: ViewProps) {
    return <View className={cn('gap-3 rounded-xl border border-border bg-card p-4', className)} {...props} />
}

export { Card }
