export const generatePackageJson = (slug, dependencies = {}, devDependencies = {}) => JSON.stringify({
  "name": slug,
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "devvit playtest",
    "build:client": "vite build",
    "setup": "node scripts/setup.js", 
    "register": "devvit upload",
    "upload": "devvit upload",
    "validate": "node scripts/validate.js"
  },
  "dependencies": {
    "@devvit/public-api": "latest",
    "@devvit/kit": "latest",
    "@devvit/web": "latest",
    ...dependencies
  },
  "devDependencies": {
    "devvit": "latest",
    "typescript": "^5.0.0",
    "vite": "^5.0.0",
    "terser": "^5.19.0",
    ...devDependencies
  }
}, null, 2);

export const generateDevvitYaml = (slug) => `
name: ${slug}
version: 0.1.0
webroot: webroot
`;

export const generateViteConfig = (hasReact = false) => `
import { defineConfig } from 'vite';
import { resolve } from 'path';
${hasReact ? "import react from '@vitejs/plugin-react';" : ""}

export default defineConfig({
  root: 'client',
  base: './',
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  resolve: {
    alias: {
      // Critical fix for "jsxDEV is not a function" in production builds
      'react/jsx-dev-runtime': 'react/jsx-runtime', 
      'react/jsx-dev-runtime.js': 'react/jsx-runtime',
    }
  },
  plugins: [
    ${hasReact ? "react({ jsxRuntime: 'automatic', fastRefresh: false })," : ""}
  ],
  assetsInclude: ['**/*.mp3', '**/*.wav', '**/*.ogg', '**/*.glb', '**/*.gltf', '**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif'],
  optimizeDeps: {
    include: [
      ${hasReact ? '"remotion", "@remotion/player", "react", "react-dom",' : ""}
      "three"
    ],
  },
  build: {
    outDir: '../webroot',
    emptyOutDir: true,
    target: 'es2020',
    minify: false, // Easier debugging, less aggressive optimization issues
    rollupOptions: {
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      }
    }
  }
});
`;

export const tsConfig = JSON.stringify({
  "compilerOptions": {
    "target": "es2020",
    "module": "es2020",
    "moduleResolution": "node",
    "lib": ["es2020", "dom"],
    "jsx": "react",
    "jsxFactory": "Devvit.createElement",
    "jsxFragmentFactory": "Devvit.Fragment",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "noImplicitAny": false
  },
  "include": [
    "src"
  ]
}, null, 2);

