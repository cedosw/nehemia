import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Ohne den Eintrag hält tailwind-merge die Logo-Größe für eine Farbe und verwirft die Textfarbe daneben.
const twMerge = extendTailwindMerge({ extend: { classGroups: { 'font-size': [{ text: ['logo'] }] } } })

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
