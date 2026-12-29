import { createGetKcContextMock } from 'keycloakify/login/KcContext'
import type { KcContext, KcContextExtension, KcContextExtensionPerPage } from '../src/login/KcContext'

const { getKcContextMock } = createGetKcContextMock<KcContextExtension, KcContextExtensionPerPage>({
    kcContextExtension: { themeName: 'nehemia', properties: {} },
    kcContextExtensionPerPage: {},
    overrides: {
        locale: { currentLanguageTag: 'de', supported: [{ languageTag: 'de', label: 'Deutsch', url: '#' }] },
        realm: {
            name: 'nehemia',
            displayName: 'Gemeinde Musterstadt',
            internationalizationEnabled: true,
            registrationEmailAsUsername: true,
        },
    },
    overridesPerPage: {
        'login.ftl': { realm: { loginWithEmailAllowed: true, registrationAllowed: false, resetPasswordAllowed: true, rememberMe: false } },
        'login-reset-password.ftl': { realm: { loginWithEmailAllowed: true, duplicateEmailsAllowed: false } },
    },
})

export type PageId = KcContext['pageId']

export function mockContext(pageId: PageId, overrides: object = {}): KcContext {
    return getKcContextMock({ pageId, overrides }) as KcContext
}

export function fieldErrors(errors: Record<string, string>) {
    const exists = (field: string) => field in errors
    return {
        exists,
        existsError: (...fields: string[]) => fields.some(exists),
        get: (field: string) => errors[field] ?? '',
        getFirstError: (...fields: string[]) => fields.map((field) => errors[field]).find(Boolean) ?? '',
        printIfExists: <T extends string>(field: string, text: T) => (exists(field) ? text : undefined),
    }
}
