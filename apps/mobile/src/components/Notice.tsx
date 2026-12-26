import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Icon } from '@/components/ui/icons'
import { TextClassContext } from '@/components/ui/text'
import { cn } from '@/lib/utils'

const variants = {
    info: { icon: 'info', iconClassName: 'stroke-foreground', surface: 'border-transparent bg-ocker', text: 'text-foreground', role: undefined },
    warnung: { icon: 'triangleAlert', iconClassName: 'stroke-warnung-foreground', surface: 'border-transparent bg-warnung', text: 'text-warnung-foreground', role: undefined },
    fehler: { icon: 'circleAlert', iconClassName: 'stroke-destructive', surface: 'border-destructive bg-card', text: 'text-destructive', role: 'alert' },
} as const

export function Notice({ variant = 'info', children }: { variant?: keyof typeof variants; children: ReactNode }) {
    const { icon, iconClassName, surface, text, role } = variants[variant]
    return (
        <View role={role} className={cn('flex-row gap-2 rounded-lg border px-3 py-2', surface)}>
            <View className="pt-0.5">
                <Icon name={icon} size={16} className={iconClassName} />
            </View>
            <View className="flex-1 gap-2">
                <TextClassContext.Provider value={cn('text-sm', text)}>{children}</TextClassContext.Provider>
            </View>
        </View>
    )
}
