module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^react-native-svg$':
      '<rootDir>/node_modules/react-native-svg/lib/commonjs/index.js',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
