import { createCn } from 'cn/config'

// Ohne den Eintrag hält cn die Logo-Größen für Farben und verwirft die Textfarbe daneben.
export const cn = createCn({ extend: { classGroups: { 'font-size': [{ text: ['logo', 'logo-lg'] }] } } })
