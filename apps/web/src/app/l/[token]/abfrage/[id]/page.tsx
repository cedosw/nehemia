import { getMyAvailabilityRequest } from '@repo/api-client'
import { callApiWithoutSignIn } from '@/api/callApi'
import { AppHinweis } from '../../AppHinweis'
import { LinkFehler } from '../../LinkFehler'
import { linkOptions } from '../../linkOptions'
import { Abfrage } from './Abfrage'

export default async function AbfragePage({ params }: PageProps<'/l/[token]/abfrage/[id]'>) {
    const { token, id } = await params
    const outcome = await callApiWithoutSignIn(getMyAvailabilityRequest({ ...linkOptions(token), path: { id } }))
    if (!outcome.ok) {
        return <LinkFehler failure={outcome.failure} homeHref={`/l/${token}`} />
    }
    return (
        <Abfrage token={token} request={outcome.data}>
            <AppHinweis />
        </Abfrage>
    )
}
