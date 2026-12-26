import { fireEvent, render, screen } from '@testing-library/react-native'
import { AccessibilityInfo } from 'react-native'
import { AnswerButtons } from '@/components/AnswerButtons'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { ListCard } from '@/components/ListCard'
import { LoadingState } from '@/components/LoadingState'
import { Notice } from '@/components/Notice'
import { ProgressBar } from '@/components/ProgressBar'
import { StatusBanner } from '@/components/StatusBanner'
import { Text } from '@/components/ui/text'

describe('Bausteine', () => {
    it('nennt neben dem Fortschrittsbalken den Stand als Text', async () => {
        await render(<ProgressBar value={4} max={6} label="4 von 6 beantwortet" />)

        expect(screen.getByText('4 von 6 beantwortet')).toBeOnTheScreen()
    })

    it('macht die ganze Listenkarte zum Link, dessen Name auch Frist und Stand nennt', async () => {
        const onPress = jest.fn()
        await render(
            <ListCard title="Gottesdienste im Mai" onPress={onPress}>
                <Text>bitte bis So., 26. April 2026</Text>
                <ProgressBar value={4} max={6} label="4 von 6 beantwortet" />
            </ListCard>
        )

        await fireEvent.press(screen.getByRole('link', { name: /Gottesdienste im Mai.*bitte bis So\., 26\. April 2026.*4 von 6 beantwortet/ }))

        expect(onPress).toHaveBeenCalledTimes(1)
    })

    it.each([
        ['offen', 'bg-primary'],
        ['erledigt', 'bg-erfolg'],
    ] as const)('zeigt den Stand „%s“ der Statusfläche als Text auf %s', async (variant, surface) => {
        await render(
            <StatusBanner variant={variant}>
                <Text>Noch 2 Termine offen</Text>
            </StatusBanner>
        )

        expect(screen.getByText('Noch 2 Termine offen')).toBeOnTheScreen()
        expect(screen.root?.props.className.split(' ')).toContain(surface)
    })

    it('benennt jede Antwort und markiert die gewählte', async () => {
        const onChange = jest.fn()
        await render(<AnswerButtons title="Gottesdienst" value="IF_NEEDED" onChange={onChange} />)
        expect(screen.getByText('Ja')).toBeOnTheScreen()
        expect(screen.getByText('Wenn nötig')).toBeOnTheScreen()
        expect(screen.getByText('Nein')).toBeOnTheScreen()
        expect(screen.getByLabelText('Wenn nötig, Gottesdienst')).toBeChecked()
        expect(screen.getByLabelText('Ja, Gottesdienst')).not.toBeChecked()

        await fireEvent.press(screen.getByLabelText('Nein, Gottesdienst'))

        expect(onChange).toHaveBeenCalledWith('NO')
    })

    it.each([
        ['info', 'bg-ocker', undefined],
        ['warnung', 'bg-warnung', undefined],
        ['fehler', 'border-destructive', 'alert'],
    ] as const)('zeigt den Hinweis „%s“ mit seinem Text auf %s', async (variant, surface, role) => {
        await render(
            <Notice variant={variant}>
                <Text>Benachrichtigungen sind aus</Text>
            </Notice>
        )

        expect(screen.getByText('Benachrichtigungen sind aus')).toBeOnTheScreen()
        expect(screen.root?.props.className.split(' ')).toContain(surface)
        expect(screen.root?.props.role).toBe(role)
    })

    it('sagt im leeren Zustand, warum nichts da ist', async () => {
        await render(<EmptyState>Gerade keine offene Abfrage.</EmptyState>)

        expect(screen.getByText('Gerade keine offene Abfrage.')).toBeOnTheScreen()
    })

    it('benennt den Ladezustand für Screenreader', async () => {
        await render(<LoadingState />)

        expect(screen.getByLabelText('Wird geladen …')).toBeOnTheScreen()
    })

    it('nennt im Fehlerzustand den Grund und bietet den erneuten Versuch an', async () => {
        const onRetry = jest.fn()
        await render(<ErrorState onRetry={onRetry}>Keine Verbindung zum Server.</ErrorState>)
        expect(screen.getByText('Keine Verbindung zum Server.')).toBeOnTheScreen()

        await fireEvent.press(screen.getByText('Erneut versuchen'))

        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('sagt den Grund eines Fehlers genau einmal an und ohne zusätzliche Live-Region', async () => {
        const announce = jest.mocked(AccessibilityInfo.announceForAccessibility)
        announce.mockClear()
        const { rerender } = await render(<ErrorState>Keine Verbindung zum Server.</ErrorState>)

        await rerender(<ErrorState>Keine Verbindung zum Server.</ErrorState>)

        expect(announce.mock.calls).toEqual([['Keine Verbindung zum Server.']])
        expect(screen.root?.props['aria-live']).toBeUndefined()
        expect(screen.root?.props.accessibilityLiveRegion).toBeUndefined()
    })

    it('bietet keinen erneuten Versuch an, wenn er nicht helfen kann', async () => {
        await render(<ErrorState>Diese Abfrage ist abgeschlossen.</ErrorState>)

        expect(screen.queryByText('Erneut versuchen')).not.toBeOnTheScreen()
    })
})
