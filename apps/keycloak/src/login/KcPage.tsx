import type { ClassKey } from 'keycloakify/login'
import DefaultPage from 'keycloakify/login/DefaultPage'
import { lazy, Suspense } from 'react'
import { classes } from './classes'
import { useI18n } from './i18n'
import type { KcContext } from './KcContext'
import DeleteCredential from './pages/DeleteCredential'
import Error from './pages/Error'
import Info from './pages/Info'
import Login from './pages/Login'
import LoginConfigTotp from './pages/LoginConfigTotp'
import LoginOtp from './pages/LoginOtp'
import LoginPageExpired from './pages/LoginPageExpired'
import LoginResetPassword from './pages/LoginResetPassword'
import LoginUpdatePassword from './pages/LoginUpdatePassword'
import LogoutConfirm from './pages/LogoutConfirm'
import Template from './Template'

const UserProfileFormFields = lazy(() => import('keycloakify/login/UserProfileFormFields'))

const defaultPageClasses = classes satisfies Partial<Record<ClassKey, string>>

export default function KcPage({ kcContext }: { kcContext: KcContext }) {
    const { i18n } = useI18n({ kcContext })
    const page = { i18n, Template, doUseDefaultCss: false }

    const ownPage = () => {
        switch (kcContext.pageId) {
            // Die Anmeldung mit Passkey bringt Skripte mit, die nur die Seite von Keycloakify einbindet.
            case 'login.ftl':
                return kcContext.enableWebAuthnConditionalUI ? undefined : <Login kcContext={kcContext} {...page} />
            case 'login-reset-password.ftl':
                return <LoginResetPassword kcContext={kcContext} {...page} />
            case 'login-update-password.ftl':
                return <LoginUpdatePassword kcContext={kcContext} {...page} />
            case 'info.ftl':
                return <Info kcContext={kcContext} {...page} />
            case 'error.ftl':
                return <Error kcContext={kcContext} {...page} />
            case 'login-page-expired.ftl':
                return <LoginPageExpired kcContext={kcContext} {...page} />
            case 'logout-confirm.ftl':
                return <LogoutConfirm kcContext={kcContext} {...page} />
            case 'login-otp.ftl':
                return <LoginOtp kcContext={kcContext} {...page} />
            case 'login-config-totp.ftl':
                return <LoginConfigTotp kcContext={kcContext} {...page} />
            case 'delete-credential.ftl':
                return <DeleteCredential kcContext={kcContext} {...page} />
        }
    }

    return (
        <Suspense>
            {ownPage() ?? (
                <DefaultPage
                    kcContext={kcContext}
                    {...page}
                    classes={defaultPageClasses}
                    UserProfileFormFields={UserProfileFormFields}
                    doMakeUserConfirmPassword
                />
            )}
        </Suspense>
    )
}
