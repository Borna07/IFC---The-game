import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      'three/examples/jsm/utils/BufferGeometryUtils': path.resolve(__dirname, 'src/utils/BufferGeometryUtilsShim.js')
    }
  }
});

