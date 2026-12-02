import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

function collectJsFiles(dir) {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectJsFiles(fullPath))
    } else if (entry.isFile() && /\.(js|mjs)$/.test(entry.name)) {
      files.push(fullPath)
    }
  }
  return files
}

const files = [
  ...collectJsFiles('src'),
  ...collectJsFiles('scripts'),
  ...collectJsFiles('tests'),
]

for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' })
}

console.log(`Syntax check passed for ${files.length} file(s).`)
