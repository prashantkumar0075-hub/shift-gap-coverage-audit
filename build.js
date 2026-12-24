const fs = require('node:fs');
fs.mkdirSync('dist', { recursive: true });
for (const file of ['index.html', 'core.js', 'ui.js']) fs.copyFileSync(file, 'dist/' + file);