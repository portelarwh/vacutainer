// LIMP-PIL · limpeza-pilulas inteiro na segunda fonte (DejaVu Sans, mais larga); onde ela não existir, o sistema usa a que tiver. Separado para os dois rodarem em paralelo no CI.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const t = fs.mkdtempSync(path.join(os.tmpdir(), 'fonte2-')), c = path.join(t, 'fonte.conf');
try {
  fs.writeFileSync(c, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts</dir><cachedir>${t}/cache</cachedir><match target="pattern"><edit name="family" mode="assign" binding="strong"><string>DejaVu Sans</string></edit></match></fontconfig>`);
  execFileSync(process.execPath, [path.join(__dirname, 'limpeza-pilulas.cjs')], { stdio: 'inherit', env: { ...process.env, FONTCONFIG_FILE: c, PILULAS_FONTE2: '1' } });
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { fs.rmSync(t, { recursive: true, force: true }); }
