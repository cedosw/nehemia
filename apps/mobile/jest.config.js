const transpiledPackages = [
    '(jest-)?react-native',
    '@react-native(-community)?',
    'expo(nent)?',
    '@expo(nent)?/',
    '@expo-google-fonts/',
    'react-navigation',
    '@react-navigation/',
    '@rn-primitives/',
    'nativewind',
    'standard-navigation',
]

module.exports = {
    preset: 'jest-expo',
    setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
    moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1', '\\.css$': '<rootDir>/src/test/emptyModule.ts' },
    // pnpm legt Pakete unter node_modules/.pnpm/<name>/node_modules/<paket> ab, maßgeblich ist das letzte node_modules
    transformIgnorePatterns: [`node_modules/(?!.*node_modules/)(?!(${transpiledPackages.join('|')}))`],
    testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
}
