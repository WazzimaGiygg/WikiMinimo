import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  renderEmulatedSurfaceBinary,
  type EmulatedSurfaceVariant,
} from '../src/server/emulatedSurface.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '..', 'public', 'mwem');

fs.mkdirSync(outDir, { recursive: true });

const variants: Array<{
  variant: EmulatedSurfaceVariant;
  langs: readonly string[];
}> = [
  { variant: 'entry', langs: ['PT', 'EN', 'ES', 'FR', 'DE', 'IT'] },
  { variant: 'portal', langs: ['PT', 'EN'] },
];

const widths = [360, 672] as const;

let totalBytes = 0;
let fileCount = 0;

for (const { variant, langs } of variants) {
  for (const lang of langs) {
    for (const logicalWidth of widths) {
      const payload = renderEmulatedSurfaceBinary({
        variant,
        lang,
        logicalWidth,
      });
      const fileName = `${variant}-${lang}-${logicalWidth}.mwem`;
      fs.writeFileSync(path.join(outDir, fileName), payload);
      totalBytes += payload.byteLength;
      fileCount += 1;
    }
  }
}

console.log(
  `Generated ${fileCount} emulated .mwem files (${(totalBytes / 1024).toFixed(1)} KB total) in ${outDir}`
);
