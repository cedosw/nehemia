import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// Keycloakify lädt seine Seiten erst beim ersten Aufruf nach, das dauert auf den Runnern länger als die Vorgabe von 1 s.
configure({ asyncUtilTimeout: 10_000 })

afterEach(cleanup)
