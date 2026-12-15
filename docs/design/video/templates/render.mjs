// Gera os vídeos: MP4 (com fundo) e MOV ProRes 4444 (com alfa, para o DaVinci Resolve).
// Uso: node render.mjs [prefixo] [--props=ficheiro.json]   ex.: node render.mjs L1  ·  node render.mjs V3  ·  node render.mjs demo
// Funciona em Windows, macOS e Linux. Opcional: BROWSER=<caminho do Chrome> para não descarregar o Chrome do Remotion.
import {execSync} from 'child_process';
const prefix = process.argv[2] ?? 'L';
// Argumentos extra passam para o Remotion, ex.: --props=props/pessoa.json
const extra = process.argv.slice(3).map((a) => `"${a}"`).join(' ');
const browser = process.env.BROWSER ? ` --browser-executable="${process.env.BROWSER}"` : '';
const run = (cmd) => execSync(cmd, {stdio: ['ignore', 'pipe', 'inherit']}).toString();
const ids = run(`npx remotion compositions src/index.ts${browser} --quiet`).split(/\s+/).filter((s) => s.startsWith(prefix));
for (const id of ids) {
  const grupo = id.startsWith('demo') ? 'demo' : id.startsWith('V') ? 'pecas' : id.startsWith('S') ? 'social' : 'logotipo';
  const cmd = id.endsWith('-png') && id.startsWith('S3')
    ? `npx remotion render src/index.ts ${id} out/${grupo}/png/${id} --sequence --image-format=png --log=error`
    : id.endsWith('-png')
    ? `npx remotion still src/index.ts ${id} out/${grupo}/png/${id}.png --log=error`
    : id.endsWith('-gif')
    ? `npx remotion render src/index.ts ${id} out/${grupo}/gif/${id}.gif --codec=gif --every-nth-frame=2 --log=error`
    : id.endsWith('alfa')
    ? `npx remotion render src/index.ts ${id} out/${grupo}/alfa/${id}.mov --codec=prores --prores-profile=4444 --image-format=png --pixel-format=yuva444p10le --log=error`
    : `npx remotion render src/index.ts ${id} out/${grupo}/mp4/${id}.mp4 --codec=h264 --crf=16 --log=error`;
  execSync(`${cmd}${browser} ${extra}`, {stdio: 'inherit'});
  console.log('ok', id);
}
