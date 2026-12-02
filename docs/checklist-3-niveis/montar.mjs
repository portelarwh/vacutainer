// Gera Checklist-3-Niveis.html a partir de modelo.html + itens.json (fonte única do conteúdo).
// Uso: node docs/checklist-3-niveis/montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const dados = JSON.parse(readFileSync(join(aqui, 'itens.json'), 'utf8'));
const modelo = readFileSync(join(aqui, 'modelo.html'), 'utf8');
if (!modelo.includes('/*__DADOS__*/null')) throw new Error('marcador de dados ausente em modelo.html');
// </ dentro de JSON em <script> precisa ser escapado
const json = JSON.stringify(dados).replace(/</g, '\\u003c');
writeFileSync(join(aqui, 'Checklist-3-Niveis.html'), modelo.replace('/*__DADOS__*/null', json));
console.log('Checklist-3-Niveis.html gerado:', dados.itens.length, 'itens');
