import '@fontsource/manrope';
import '@fontsource/jetbrains-mono';

import './app/globals.css';

import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';

import { createI18n } from './shared/i18n/i18n';
import { DEFAULT_LOCALE } from './shared/i18n/locales';
import { LogPage } from './features/log/LogPage';

const i18n = createI18n(DEFAULT_LOCALE);

const root = document.getElementById('root');
if (!root) {
  throw new Error('Elemento #root não encontrado no index.html');
}

createRoot(root).render(
  <I18nextProvider i18n={i18n}>
    <LogPage />
  </I18nextProvider>,
)
