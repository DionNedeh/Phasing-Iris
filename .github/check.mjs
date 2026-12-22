// Before anything goes live: is the page whole, does it stand on its own, and is it the same game as the ZIP?   node .github/check.mjs
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'

const wrong = [], page = readFileSync('docs/index.html', 'utf8'), readme = readFileSync('README.md', 'utf8')
const game = t => t.slice(t.lastIndexOf('\n<script>') + 9, t.lastIndexOf('</script>')), lock = page.match(/script-src 'sha256-([A-Za-z0-9+/=]+)'/)?.[1]
if (!lock || createHash('sha256').update(game(page)).digest('base64') !== lock) wrong.push('the security policy does not fit the script, so the page would be dead')
if (/<(script|img|link|iframe)[^>]+(src|href)=["']?https?:/i.test(page)) wrong.push('the page loads something from another site')
if (/__game\b|\/home\/|\/tmp\/|C:\\Users/.test(page)) wrong.push('test hooks or a path from someone\'s computer are inside the page')
for (const f of ['docs/cover.jpg', 'docs/trailer.mp4']) if (!existsSync(f) || statSync(f).size < 2e4) wrong.push(f + ' is missing')

const zips = readdirSync('release').filter(f => f.endsWith('.zip')), named = readme.match(/release\/(phasing-iris-[\d.]+\.zip)/)?.[1]
if (!zips.includes(named)) wrong.push('README.md points at a ZIP that is not here')
else { const z = readFileSync('release/' + named), n = z.readUInt16LE(26), at = 30 + n + z.readUInt16LE(28), first = inflateRawSync(z.subarray(at, at + z.readUInt32LE(18))).toString(); if (z.toString('utf8', 30, 30 + n) !== 'index.html' || game(first) !== game(page)) wrong.push('the ZIP holds a different version of the game') }
for (const [, a, b] of readme.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)) { const f = (a || b).replace(/[?#].*/, ''); if (f && !/^[a-z]+:/i.test(f) && !existsSync(f)) wrong.push('README.md points at ' + f + ', which is not here') }

if (wrong.length) { console.error('Not ready:\n- ' + wrong.join('\n- ')); process.exit(1) } console.log('Ready: the page is whole, loads nothing from elsewhere, and matches ' + named)
