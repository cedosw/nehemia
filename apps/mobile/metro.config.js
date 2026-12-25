const { getDefaultConfig } = require('expo/metro-config')
const { withNativewind } = require('nativewind/metro')

// Ein rem wie im Web, sonst rechnet react-native-css mit 14 px und h-11 wird niedriger als 44 px
module.exports = withNativewind(getDefaultConfig(__dirname), { inlineRem: 16 })
