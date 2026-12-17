const fs = require('fs'), path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Little Red Lab</title>
<meta name="claude:search" content="Little Red Lab is a teaching simulator with a synthetic Singapore population of about 2,900 fictional residents in twelve districts. Students submit an ethics form, recruit residents, run questionnaires, measurements and programme trials, and export CSV files for analysis. It looks like a research workspace with a map, tables and a dashboard, similar in spirit to The Islands virtual population.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
${src('style.css')}</style>
</head>
<body>
${src('body.html')}
<script>
${src('access.js')}
</script>
<script>
${src('engine.js')}
</script>
<script>
${src('app.js')}
</script>
</body>
</html>
`;
fs.mkdirSync(__dirname, { recursive: true });
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('built', (html.length / 1024).toFixed(0) + ' KB');
