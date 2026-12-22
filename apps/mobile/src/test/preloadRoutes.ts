import fs from 'fs'
import path from 'path'

// Expo Router lädt Routen erst beim ersten Rendern. Das Übersetzen der App und ihrer Abhängigkeiten ist beim
// Kaltstart langsam (in der CI über 5 s) und würde sonst im ersten Test auf dessen Zeitlimit angerechnet.
const routesDirectory = path.resolve(__dirname, '../app')

fs.readdirSync(routesDirectory, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.tsx'))
  .forEach((file) => require(path.join(routesDirectory, file)))
