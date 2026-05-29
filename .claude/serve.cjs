const http = require('http');
const fs   = require('fs');
const path = require('path');
const dir  = path.join(__dirname, '..', 'crm-deploy');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json' };
http.createServer((req, res) => {
  const file = path.join(dir, req.url === '/' ? 'index.html' : req.url);
  fs.readFile(file, (err, data) => {
    if (err) { fs.readFile(path.join(dir,'index.html'), (e,d) => { res.writeHead(200,{'Content-Type':'text/html'}); res.end(d); }); return; }
    res.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'text/plain'});
    res.end(data);
  });
}).listen(5500, () => console.log('serving crm-deploy on :5500'));
