import { render, screen } from '@testing-library/react-native'
import { CityWall } from '@/components/CityWall'
import { Logo } from '@/components/Logo'

describe('Logo und Stadtmauer', () => {
    it('gibt dem Logo einen zugänglichen Namen', async () => {
        await render(<Logo />)

        expect(screen.getByRole('img', { name: 'Nehemia' })).toBeOnTheScreen()
    })

    it('verbirgt die Stadtmauer für Screenreader', async () => {
        await render(<CityWall width={218} height={118} />)

        expect(screen.queryByTestId('stadtmauer')).not.toBeOnTheScreen()
        expect(screen.getByTestId('stadtmauer', { includeHiddenElements: true })).toBeOnTheScreen()
    })
})
