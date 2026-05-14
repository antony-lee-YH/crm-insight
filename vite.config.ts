import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'url';
// Fix: Import process to provide types for process.cwd()
import process from 'process';

// Fix: Define __dirname in ES module scope.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');

  // 產生日期字串，e.g. 20260514
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() +1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;

  return {
    base: './', // Use relative paths for assets
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    },
    define: {
      // Expose env variables to the client
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    },
    build: {
      rollupOptions: {
        output: {
          entryFileNames: `assets/index-${dateStr}.js`,
        }
      }
    }
  };
});