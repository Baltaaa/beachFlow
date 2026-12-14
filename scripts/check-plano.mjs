// pnpm check:plano — src/components/plano/ tiene que ser copia exacta de la
// de priusApp (ver PORTABILIDAD.md). Si el repo de priusApp está al lado
// (../../prius-app), compara las dos carpetas byte a byte y falla con la
// lista de diferencias. Si no está (CI, otra máquina), avisa y sale sin error.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const local = resolve(raiz, 'src/components/plano')
const prius = resolve(raiz, '../../prius-app/src/components/plano')

if (!existsSync(prius)) {
  console.warn(`check:plano: no encontré ${prius}; no se puede comparar (se sigue sin error).`)
  process.exit(0)
}

const diff = spawnSync('diff', ['-r', prius, local], { encoding: 'utf8' })
if (diff.status === 0) {
  console.log('check:plano: src/components/plano es idéntica a la de priusApp.')
  process.exit(0)
}
console.error('check:plano: src/components/plano NO es igual a la de priusApp:\n')
console.error(diff.stdout || diff.stderr)
process.exit(1)
