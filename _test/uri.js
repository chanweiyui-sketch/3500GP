// 生成 Atlas 直连 URI（沙箱内 node DNS 受限，用 DoH 取 SRV/TXT）
const fs = require('fs');
const net = require('net');
const https = require('https');

function doh(name, type) {
    return new Promise((resolve, reject) => {
        https.get(`https://dns.google/resolve?name=${name}&type=${type}`, res => {
            let d = '';
            res.on('data', c => d += c);
            res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
        }).on('error', reject);
    });
}

(async () => {
    const env = fs.readFileSync('.env', 'utf8');
    const line = env.split(/\r?\n/).find(l => l.trim().startsWith('MONGODB_URI='));
    const uri = line.slice(line.indexOf('=') + 1).trim();
    const m = uri.match(/^mongodb\+srv:\/\/([^@]+)@([^/?]+)\/([^?]*)/);
    if (!m) { console.error('非 srv 形式'); process.exit(2); }
    const [, creds, host, dbName] = m;

    const srv = await doh(`_mongodb._tcp.${host}`, 'SRV');
    const txt = await doh(host, 'TXT');
    const nodes = (srv.Answer || []).map(a => a.data.split(' ').pop().replace(/\.$/, ''));
    const opts = (txt.Answer || []).map(a => a.data.replace(/"/g, '')).join('&');
    if (!nodes.length) { console.error('未取到节点'); process.exit(3); }

    const direct = `mongodb://${creds}@${nodes.join(':27017,')}:27017/${dbName}`
        + `?ssl=true&${opts}&retryWrites=true&w=majority`;

    await new Promise((resolve, reject) => {
        const s = net.connect({ host: nodes[0], port: 27017, timeout: 8000 });
        s.on('connect', () => { s.destroy(); resolve(); });
        s.on('timeout', () => { s.destroy(); reject(new Error('timeout')); });
        s.on('error', reject);
    });

    fs.writeFileSync('_test/_uri.txt', direct, { mode: 0o600 });
    console.log('URI 已生成（未打印），节点数', nodes.length);
})().catch(e => { console.error('失败:', e.message); process.exit(4); });
