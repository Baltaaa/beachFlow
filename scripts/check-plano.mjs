// pnpm check:crm (alias: check:plano) — lo que es copia exacta de priusApp
// tiene que seguir siéndolo:
// - src/components/plano/ (ver PORTABILIDAD.md);
// - src/lib/unidadIcono.js y su test (los emojis de unidad del CRM).
// Si el repo de priusApp está al lado (../../prius-app), compara byte a byte
// y falla con la lista de diferencias. Si no está (CI, otra máquina), avisa y
// sale sin error.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const prius = resolve(raiz, '../../prius-app')

const COPIAS = ['src/components/plano', 'src/lib/unidadIcono.js', 'src/lib/unidadIcono.test.ts']

if (!existsSync(prius)) {
  console.warn(`check:crm: no encontré ${prius}; no se puede comparar (se sigue sin error).`)
  process.exit(0)
}

let fallas = 0
for (const ruta of COPIAS) {
  const diff = spawnSync('diff', ['-r', resolve(prius, ruta), resolve(raiz, ruta)], { encoding: 'utf8' })
  if (diff.status === 0) {
    console.log(`check:crm: ${ruta} es idéntica a la de priusApp.`)
  } else {
    fallas++
    console.error(`check:crm: ${ruta} NO es igual a la de priusApp:\n${diff.stdout || diff.stderr}`)
  }
}
process.exit(fallas ? 1 : 0)
