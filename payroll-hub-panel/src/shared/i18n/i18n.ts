import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'

import { ptBR } from './messages/pt-BR'
import { en } from './messages/en'
import { DEFAULT_LOCALE, type SupportedLocale } from './locales'

export const catalogs = {
  'pt-BR': ptBR,
  en,
} as const

export const createI18n = (locale: SupportedLocale = DEFAULT_LOCALE) => {
  const instance = i18next.createInstance()
  instance.use(initReactI18next)
  void instance.init({
    resources: {
      'pt-BR': { translation: ptBR },
      en: { translation: en },
    },
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  })
  return instance
}
