// Cópia do cifrar.mjs do hb-plataforma-pages (08/12/2026), com a base da régua. Junta o build do hb-digital-ux num HTML só (JS e CSS dentro; imagens já vêm em data URI do build) e cifra com a
// senha (AES-GCM, chave por PBKDF2-SHA256). O que vai para o GitHub Pages é só a página da senha com o app cifrado:
// sem a senha, nem o código fica legível.
// Uso: SENHA=... node cifrar.mjs <pasta do build> <pasta de saída>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes, pbkdf2Sync, createCipheriv } from 'node:crypto'

const [, , build, saida] = process.argv
const senha = process.env.SENHA
if (!build || !saida || !senha) {
  console.error('Uso: SENHA=... node cifrar.mjs <build> <saída>')
  process.exit(1)
}

let html = readFileSync(join(build, 'index.html'), 'utf8')
const base = process.env.BASE || '/hb-regua-cobranca/'
const arquivo = (url) => readFileSync(join(build, url.replace(base, '')), 'utf8')

// O CSS e o JS do build, dentro do HTML.
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, url) => `<style>${arquivo(url)}</style>`)
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, url) => {
  const js = arquivo(url).replace(/<\/script/gi, '<\\/script')
  return `<script type="module">${js}</script>`
})
if (html.includes(`src="${base}assets`) || html.includes(`href="${base}assets`)) {
  console.error('Sobrou arquivo de assets fora do HTML.')
  process.exit(1)
}

const sal = randomBytes(16)
const iv = randomBytes(12)
const ITERACOES = 310000
const chave = pbkdf2Sync(senha, sal, ITERACOES, 32, 'sha256')
const cifra = createCipheriv('aes-256-gcm', chave, iv)
const dados = Buffer.concat([cifra.update(Buffer.from(html, 'utf8')), cifra.final(), cifra.getAuthTag()])

const pagina = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Régua de cobrança · protótipo</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f8f9fb;font-family:Inter,system-ui,sans-serif;color:#0c0c0c}
  form{width:min(400px,calc(100vw - 32px));background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;display:grid;gap:16px;box-shadow:0 4px 16px rgba(12,12,12,.06)}
  h1{margin:0;font-size:22px;font-weight:700;color:#274c9e}
  p{margin:0;font-size:14px;color:#6b7280}
  label{font-size:14px;font-weight:500}
  input{width:100%;height:48px;margin-top:6px;padding:0 14px;border:1px solid #d1d5db;border-radius:8px;font:inherit;font-size:16px}
  input:focus{outline:2px solid #274c9e;outline-offset:1px;border-color:#274c9e}
  button{height:48px;border:0;border-radius:8px;background:#274c9e;color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
  button:disabled{opacity:.6;cursor:wait}
  .erro{color:#d30000;font-size:14px;min-height:20px}
</style>
</head>
<body>
<form id="f" autocomplete="off">
  <h1>Régua de cobrança · protótipo</h1>
  <p>Régua de cobrança. Digite a senha para abrir.</p>
  <label>Senha<input id="s" type="password" required autofocus></label>
  <div class="erro" id="e" role="alert"></div>
  <button id="b" type="submit">Abrir</button>
</form>
<script>
(function(){
  var SAL='${sal.toString('base64')}', IV='${iv.toString('base64')}', N=${ITERACOES};
  var DADOS='${dados.toString('base64')}';
  var CHAVE='hb-regua-cobranca-chave';
  function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
  function abrir(bruta){
    return crypto.subtle.importKey('raw',bruta,'AES-GCM',false,['decrypt'])
      .then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:b64(IV)},k,b64(DADOS))})
      .then(function(p){montar(new TextDecoder().decode(p))});
  }
  // Rev 2026-12-04: o app substitui a página inteira sem document.open/write. Com a senha guardada na sessão, a abertura
  // corria antes de a página da senha terminar de carregar; o navegador ignorava o document.open e colava o app embaixo do
  // card da senha. Agora o HTML do app entra por DOMParser (cabeça, corpo e atributos) e os scripts são recriados para rodar.
  function montar(h){
    var d=new DOMParser().parseFromString(h,'text/html');
    var raiz=document.documentElement;
    for(var i=raiz.attributes.length-1;i>=0;i--)raiz.removeAttribute(raiz.attributes[i].name);
    for(var j=0;j<d.documentElement.attributes.length;j++){var a=d.documentElement.attributes[j];raiz.setAttribute(a.name,a.value)}
    document.head.innerHTML=d.head.innerHTML;
    document.body.innerHTML=d.body.innerHTML;
    for(var k=document.body.attributes.length-1;k>=0;k--)document.body.removeAttribute(document.body.attributes[k].name);
    for(var m=0;m<d.body.attributes.length;m++){var b2=d.body.attributes[m];document.body.setAttribute(b2.name,b2.value)}
    [].slice.call(document.querySelectorAll('script')).forEach(function(velho){
      var novo=document.createElement('script');
      for(var n=0;n<velho.attributes.length;n++)novo.setAttribute(velho.attributes[n].name,velho.attributes[n].value);
      novo.textContent=velho.textContent;velho.parentNode.replaceChild(novo,velho);
    });
  }
  function quandoPronto(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn()}
  function derivar(senha){
    return crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits'])
      .then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',salt:b64(SAL),iterations:N,hash:'SHA-256'},k,256)});
  }
  var guardada=sessionStorage.getItem(CHAVE);
  if(guardada){quandoPronto(function(){abrir(b64(guardada)).catch(function(){sessionStorage.removeItem(CHAVE)})})}
  document.getElementById('f').addEventListener('submit',function(ev){
    ev.preventDefault();
    var b=document.getElementById('b'),e=document.getElementById('e');
    b.disabled=true;e.textContent='';
    derivar(document.getElementById('s').value).then(function(bits){
      var u=new Uint8Array(bits),s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);
      sessionStorage.setItem(CHAVE,btoa(s));
      return abrir(bits);
    }).catch(function(){sessionStorage.removeItem(CHAVE);e.textContent='Senha incorreta.';b.disabled=false});
  });
})();
</script>
</body>
</html>
`

mkdirSync(saida, { recursive: true })
writeFileSync(join(saida, 'index.html'), pagina)
writeFileSync(join(saida, '404.html'), pagina) // qualquer rota cai na mesma página
writeFileSync(join(saida, '.nojekyll'), '')
console.log(`ok: ${(pagina.length / 1024 / 1024).toFixed(1)} MB`)
