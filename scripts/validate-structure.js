/**
 * Validates that all required BPMS architecture directories exist
 */
import fs from 'fs';
import path from 'path';

const requiredDirs = [
  '.github/workflows',
  'docs',
  'database',
  'backend/appscript',
  'backend/services',
  'backend/helpers',
  'backend/middleware',
  'backend/config',
  'frontend',
  'src/api',
  'src/assets',
  'src/components/ui',
  'src/components/common',
  'src/components/architecture',
  'src/config',
  'src/context',
  'src/hooks',
  'src/layouts',
  'src/pages',
  'src/routes',
  'src/services',
  'src/store',
  'src/styles',
  'src/types',
  'src/utils',
  'prompts',
  'assets',
  'testing/unit',
  'testing/e2e',
  'scripts'
];

let missing = 0;
requiredDirs.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ Missing directory: ${dir}`);
    missing++;
  }
});

if (missing === 0) {
  console.log('✅ BPMS Architecture Structure Validation Passed! All required directories exist.');
} else {
  console.error(`❌ Validation Failed: ${missing} missing directories.`);
  process.exit(1);
}
