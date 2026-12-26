import { fireEvent, render, screen } from '@testing-library/react-native'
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

    it('macht die ganze Listenkarte zum Link mit dem Titel als Namen', async () => {
        const onPress = jest.fn()
        await render(
            <ListCard title="Gottesdienste im Mai" onPress={onPress}>
                <Text>bitte bis So., 26. April 2026</Text>
            </ListCard>
        )
        expect(screen.getByText('bitte bis So., 26. April 2026')).toBeOnTheScreen()

        await fireEvent.press(screen.getByRole('link', { name: 'Gottesdienste im Mai' }))

        expect(onPress).toHaveBeenCalledTimes(1)
    })

    it.each(['offen', 'erledigt'] as const)('zeigt den Stand „%s“ der Statusfläche als Text', async (variant) => {
        await render(
            <StatusBanner variant={variant}>
                <Text>Noch 2 Termine offen</Text>
            </StatusBanner>
        )

        expect(screen.getByText('Noch 2 Termine offen')).toBeOnTheScreen()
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

    it.each(['info', 'warnung', 'fehler'] as const)('zeigt den Hinweis „%s“ mit seinem Text', async (variant) => {
        await render(
            <Notice variant={variant}>
                <Text>Benachrichtigungen sind aus</Text>
            </Notice>
        )

        expect(screen.getByText('Benachrichtigungen sind aus')).toBeOnTheScreen()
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

    it('bietet keinen erneuten Versuch an, wenn er nicht helfen kann', async () => {
        await render(<ErrorState>Diese Abfrage ist abgeschlossen.</ErrorState>)

        expect(screen.queryByText('Erneut versuchen')).not.toBeOnTheScreen()
    })
})
