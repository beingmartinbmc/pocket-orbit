import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const site = 'dist/pocket-orbit'
mkdirSync(site, {recursive:true})
const hash = createHash('sha256')
for (const path of ['index.html','style.css','app.js','audio.js','catalog.js','engine.js','manifest.webmanifest','sw.js','assets','games']) {
  cpSync(path,join(site,path),{recursive:true})
}
const files = readdirSync(site, {recursive:true,withFileTypes:true}).filter(f=>f.isFile())
for (const file of files.sort((a,b)=>a.name.localeCompare(b.name))) {
  hash.update(file.name).update(readFileSync(join(file.parentPath,file.name)))
}
// The worker imports this file, so a changed release starts a new cache installation.
const catalog = join(site,'catalog.js')
const revision = hash.digest('hex').slice(0,16)
writeFileSync(catalog,readFileSync(catalog,'utf8').replace("cachePrefix + '2'", "cachePrefix + '"+revision+"'"))
console.log('Built Pocket Orbit',revision)
