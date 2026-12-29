// Gives each picture in img/ its own number, the start of its SHA-256, in picver.js. Phones keep a picture until its number changes.
//   node tools/stamp.js          after adding or changing a picture
//   node tools/stamp.js --check  only says whether that's needed
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), sum = f => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const list = (dir, pre = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? list(path.join(dir, f.name), pre + f.name + '/') : f.name.endsWith('.webp') ? [[pre + f.name.slice(0, -5), sum(path.join(dir, f.name))]] : []);
const text = '// Made by tools/stamp.js: run it after changing a picture. If a merge clashes here, just run it again\nconst PICVER = {\n' + list(path.join(root, 'img')).sort(([a], [b]) => a < b ? -1 : 1).map(([n, v]) => `  '${n}': '${v}'`).join(',\n') + '\n};\n';
const file = path.join(root, 'picver.js'), same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text;
if (require.main !== module) module.exports = same;
else if (process.argv.includes('--check')) { console.log(same ? 'ok   every picture has its number' : 'FAIL picver.js is out of date: run node tools/stamp.js'); process.exitCode = same ? 0 : 1 }
else { fs.writeFileSync(file, text); console.log(same ? 'Nothing changed.' : 'picver.js is up to date.') }
