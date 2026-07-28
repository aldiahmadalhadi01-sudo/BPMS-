/**
 * Node.js script to create local .env from .env.example if missing
 */
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const envPath = path.join(root, '.env');
const examplePath = path.join(root, '.env.example');

if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
  fs.copyFileSync(examplePath, envPath);
  console.log('✅ Created .env file from .env.example');
} else if (fs.existsSync(envPath)) {
  console.log('ℹ️ .env file already exists.');
} else {
  console.error('❌ .env.example file not found.');
}
