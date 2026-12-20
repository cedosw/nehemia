export const appId = 'de.fegsb.nehemia'

export const personalLinkPath = '/l/*'

export function appleTeamId() {
    return process.env.APPLE_TEAM_ID
}

export function androidCertFingerprints() {
    return (process.env.ANDROID_CERT_SHA256_FINGERPRINTS ?? '')
        .split(',')
        .map((fingerprint) => fingerprint.trim())
        .filter((fingerprint) => fingerprint !== '')
}
