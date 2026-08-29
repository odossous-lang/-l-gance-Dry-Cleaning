import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // supabase-js est importé depuis un CDN (esm.sh) dans le code source ;
      // on l'exclut du bundle pour que Vite laisse l'import tel quel, à
      // charger par le navigateur au moment de l'exécution.
      external: ['https://esm.sh/@supabase/supabase-js@2'],
    },
  },
})
