import type { ReactNode } from 'react'
import { ScrollView, View, type ScrollViewProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CityWall } from '@/components/CityWall'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { Text } from '@/components/ui/text'

// Der Streifen unter der Statusleiste setzt den Seitenkopf fort, so bleibt beim Scrollen nichts hinter der Uhr stehen
export function PageFrame({ children }: { children: ReactNode }) {
    return (
        <View className="flex-1 bg-background">
            <SafeAreaView edges={['top']} className="bg-saarwasser" />
            <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1">
                {children}
            </SafeAreaView>
        </View>
    )
}

export function PageHeader({ children, fillsOverscroll = true }: { children?: ReactNode; fillsOverscroll?: boolean }) {
    return (
        <View>
            {fillsOverscroll && <View className="absolute -top-[500px] right-0 left-0 h-[500px] bg-saarwasser" />}
            <View className="overflow-hidden rounded-b-[28px] bg-saarwasser">
                <View className="absolute top-0 right-0 opacity-75">
                    <CityWall width={218} height={118} />
                </View>
                <View className="gap-3.5 px-5 pt-6 pb-7">
                    <Logo />
                    {children}
                </View>
            </View>
        </View>
    )
}

export function PageTitle({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <Text variant="h1" role="heading" className={className}>
            {children}
        </Text>
    )
}

export function BackButton({ onPress }: { onPress: () => void }) {
    return (
        <Button variant="ghost" className="-ml-3 self-start px-3" onPress={onPress}>
            <Icon name="chevronLeft" size={18} className="stroke-primary" />
            <Text className="text-primary">Zurück</Text>
        </Button>
    )
}

type PageProps = Pick<ScrollViewProps, 'refreshControl' | 'testID'> & { header: ReactNode; children: ReactNode }

export function Page({ header, children, ...scrollViewProps }: PageProps) {
    return (
        <PageFrame>
            <ScrollView contentContainerClassName="pb-8" keyboardShouldPersistTaps="handled" {...scrollViewProps}>
                {header}
                <View className="gap-4 px-4 pt-5">{children}</View>
            </ScrollView>
        </PageFrame>
    )
}
