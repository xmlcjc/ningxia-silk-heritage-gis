import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const data = require('@iconify-json/gis/icons.json');
const ID = 'virtual:gis-icons', RE = /\bgis:([a-z0-9-]+)(?![A-Za-z0-9_-])|icon\s*:\s*['"]([a-z0-9-]+)['"]/g;
export default function gisSubset() {
  let dev = false;
  return {
    name: 'gis-subset',
    configResolved(c) { dev = c.command === 'serve'; },
    resolveId(id) { if (id === ID) return '\0' + ID; },
    load(id) {
      if (id !== '\0' + ID) return;
      if (dev) return `export default ${JSON.stringify(data)}`;
      const used = new Set();
      for (const file of fs.readdirSync('src', { recursive: true })) {
        if (!/\.(vue|js)$/i.test(file)) continue;
        const text = fs.readFileSync(path.join('src', file), 'utf8');
        for (const m of text.matchAll(RE)) used.add(m[1] || m[2]);
      }
      const icons = Object.fromEntries(Object.entries(data.icons).filter(([n]) => used.has(n)));
      return `export default ${JSON.stringify({ ...data, icons })}`;
    }
  };
}
