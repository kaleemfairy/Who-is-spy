import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The client talks to the API through VITE_SERVER_URL (see .env.example);
// in development that defaults to the local server on port 4000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
