// Prints dist/rates/ as a PDF for its download button, after the build. The PDF has the main rates, so it goes only into dist/, never into the repository.
import { execFile, spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { RATES_PDF, withPdf } from './lib/ads.mjs';
import { ROOT } from './lib/store.mjs';
const page = join(ROOT, 'dist/rates/index.html'), file = join(ROOT, 'dist', RATES_PDF), port = 8097;
if (!existsSync(page)) { console.log('No rates page, so no PDF'); process.exit(); }
const server = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
try {
  const url = `http://localhost:${port}/rates/`;
  for (let i = 0; !(await fetch(url).then((r) => r.ok, () => false)); i++) { if (i > 40) throw new Error('the local site did not open'); await new Promise((ok) => setTimeout(ok, 250)); }
  await promisify(execFile)(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=10000', `--print-to-pdf=${file}`, url], { timeout: 60000 });
  const pdf = readFileSync(file);
  // Without its pictures it would be much smaller.
  if (pdf.subarray(0, 5).toString() !== '%PDF-' || pdf.length < 300000) throw new Error(`the PDF is not complete (${pdf.length} bytes)`);
  writeFileSync(page, withPdf(readFileSync(page, 'utf8')));
  console.log(`Rate sheet: ${Math.round(pdf.length / 1000)} KB`);
} catch (e) { rmSync(file, { force: true }); console.warn(`::warning::no PDF of the rates: ${e.message.split('\n')[0]}`); } finally { server.kill(); }
