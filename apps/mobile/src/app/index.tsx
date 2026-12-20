import { HomeScreen } from '@/components/HomeScreen'
import { StartScreen } from '@/components/StartScreen'
import { useBinding } from '@/binding/BindingProvider'

export default function Index() {
    const { state } = useBinding()
    if (state.status === 'loading') return null
    return state.status === 'bound' ? <HomeScreen device={state.device} /> : <StartScreen notice={state.notice} />
}
