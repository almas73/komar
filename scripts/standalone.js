import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const {output}=await build({build:{write:false,modulePreload:false,assetsInlineLimit:Infinity}})
const script=output.find(file=>file.type==='chunk').code
const css=output.find(file=>file.fileName.endsWith('.css')).source
const html=(await readFile('index.html','utf8'))
  .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script type="module">'+script.replaceAll('</script','<\\/script')+'</script>')
await writeFile('Komar.html',html)
