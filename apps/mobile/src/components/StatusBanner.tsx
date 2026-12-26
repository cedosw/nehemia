import type { ReactNode } from 'react'
import { View } from 'react-native'
import { TextClassContext } from '@/components/ui/text'
import { cn } from '@/lib/utils'

const variantClassNames = {
    offen: { surface: 'bg-primary', text: 'text-primary-foreground' },
    erledigt: { surface: 'bg-erfolg', text: 'text-erfolg-foreground' },
}

export function StatusBanner({ variant, children }: { variant: keyof typeof variantClassNames; children: ReactNode }) {
    const classNames = variantClassNames[variant]
    return (
        <View role="status" className={cn('gap-0.5 rounded-xl p-4', classNames.surface)}>
            <TextClassContext.Provider value={classNames.text}>{children}</TextClassContext.Provider>
        </View>
    )
}
