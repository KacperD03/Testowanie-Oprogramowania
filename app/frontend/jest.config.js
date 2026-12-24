module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['**/tests/**/*.test.{js,jsx}'],
  setupFilesAfterEnv: ['<rootDir>/tests/setupTests.js'],
  moduleNameMapper: {
    '\\.(css|less|scss)$': 'identity-obj-proxy',
  },
  collectCoverageFrom: [
    'src/utils/**/*.{js,jsx}',
    'src/components/**/*.{js,jsx}',
  ],
  coverageReporters: ['json', 'text-summary', 'lcov'],
};
