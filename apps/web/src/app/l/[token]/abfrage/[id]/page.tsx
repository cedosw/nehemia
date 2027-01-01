import { getMyAvailabilityRequest } from '@repo/api-client'
import { callApiWithoutSignIn } from '@/api/callApi'
import { AppHint } from '../../AppHint'
import { LinkFailure } from '../../LinkFailure'
import { linkOptions } from '../../linkOptions'
import { MyAvailabilityRequestView } from './MyAvailabilityRequestView'

export default async function AnswerPage({ params }: PageProps<'/l/[token]/abfrage/[id]'>) {
    const { token, id } = await params
    const outcome = await callApiWithoutSignIn(getMyAvailabilityRequest({ ...linkOptions(token), path: { id } }))
    if (!outcome.ok) {
        return <LinkFailure failure={outcome.failure} homeHref={`/l/${token}`} />
    }
    return (
        <MyAvailabilityRequestView token={token} request={outcome.data}>
            <AppHint />
        </MyAvailabilityRequestView>
    )
}
