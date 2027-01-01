import {defineConfig} from 'vitest/config'
import tailwind from '@tailwindcss/vite'
export default defineConfig({build:{assetsInlineLimit:0},plugins:[tailwind()],test:{include:['tests/**/*.test.ts']}})
