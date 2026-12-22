// Expo Router lädt Routen erst beim ersten Rendern. Das Übersetzen der App und ihrer Abhängigkeiten ist beim
// Kaltstart langsam (in der CI über 5 s) und würde sonst im ersten Test auf dessen Zeitlimit angerechnet.
import '@/app/_layout'
import '@/app/index'
import '@/app/abfrage/[id]'
import '@/app/einstellungen'
import '@/app/scannen'
import '@/app/l/[token]'
