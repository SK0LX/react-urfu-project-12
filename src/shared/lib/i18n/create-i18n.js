import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import ru from '../../locales/ru.js'

export default async function createI18n() {
  const i18n = createInstance()
  await i18n.use(initReactI18next).init({
    lng: 'ru',
    fallbackLng: 'ru',
    supportedLngs: ['ru'],
    resources: { ru: { translation: structuredClone(ru) } },
    interpolation: { escapeValue: false },
  })
  return i18n
}
