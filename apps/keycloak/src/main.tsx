import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { KcPage } from './kc.gen'
import './index.css'

if (window.kcContext) {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <KcPage kcContext={window.kcContext} />
        </StrictMode>
    )
}
