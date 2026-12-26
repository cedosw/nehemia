import type { Meta, StoryObj } from '@storybook/react-vite'
import { AssignmentPill } from '@repo/ui/components/AssignmentPill'
import { AvailabilityTile } from '@repo/ui/components/AvailabilityTile'
import { Chip } from '@repo/ui/components/Chip'
import { MatrixCell, MatrixColumnButton, MatrixColumnHead, MatrixCorner, MatrixHeadRow, MatrixRow, MatrixRowName, MatrixSummaryCell, MatrixSummaryHead, MatrixTable } from '@repo/ui/components/MatrixTable'

const meta = { title: 'Bausteine/MatrixTable', component: MatrixTable } satisfies Meta<typeof MatrixTable>

export default meta

const columns = ['So., 3. Januar 2027', 'So., 10. Januar 2027', 'So., 17. Januar 2027']

export const Einteilung: StoryObj = {
    render: () => (
        <div className="p-4">
            <MatrixTable aria-label="Einteilung">
                <thead>
                    <MatrixHeadRow>
                        <MatrixCorner>Mitarbeiter</MatrixCorner>
                        {columns.map((column, index) => (
                            <MatrixColumnHead key={column}>
                                <MatrixColumnButton>
                                    <span className="font-semibold">{column}</span>
                                    <Chip size="sm" variant={index === 2 ? 'warnung' : 'erfolg'}>
                                        {index === 2 ? 'ohne Leitung' : 'besetzt'}
                                    </Chip>
                                </MatrixColumnButton>
                            </MatrixColumnHead>
                        ))}
                        <MatrixSummaryHead>Einsätze</MatrixSummaryHead>
                    </MatrixHeadRow>
                </thead>
                <tbody>
                    <MatrixRow>
                        <MatrixRowName>
                            <span className="font-semibold">Anna Muster</span>
                        </MatrixRowName>
                        <MatrixCell>
                            <AvailabilityTile tone="yes">
                                <span>Ja</span>
                                <ul className="flex">
                                    <AssignmentPill>Le</AssignmentPill>
                                </ul>
                            </AvailabilityTile>
                        </MatrixCell>
                        <MatrixCell>
                            <AvailabilityTile tone="ifNeeded">
                                <span>Wenn nötig</span>
                            </AvailabilityTile>
                        </MatrixCell>
                        <MatrixCell>
                            <AvailabilityTile tone="open">
                                <span>Offen</span>
                            </AvailabilityTile>
                        </MatrixCell>
                        <MatrixSummaryCell>1</MatrixSummaryCell>
                    </MatrixRow>
                </tbody>
            </MatrixTable>
        </div>
    ),
}
