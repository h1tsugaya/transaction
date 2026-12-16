
module.exports = {
  rootDir: '.',

  testEnvironment: 'node',

  testMatch: [
    '<rootDir>/src/**/*.spec.ts',
  ],

  moduleFileExtensions: [
    'js',
    'json',
    'ts',
  ],

  extensionsToTreatAsEsm: ['.ts'],

  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'ESNext',
          moduleResolution: 'Bundler',
          target: 'ES2022',
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          esModuleInterop: true,
        },
      },
    ],
  },

  setupFiles: ['reflect-metadata'],

  collectCoverageFrom: [
    'src/**/*.service.ts',
  ],

  coverageDirectory: 'coverage',

  clearMocks: true,
};
