import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'hooks/index': 'src/hooks/index.ts',
  },
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  external: [
    'react',
    'react-dom',
    '@lifi/sdk',
    'wagmi',
    'viem',
    '@tanstack/react-query',
    '@rainbow-me/rainbowkit',
  ],
  treeshake: true,
  minify: false,
  banner: {
    js: '"use client";',
  },
});
