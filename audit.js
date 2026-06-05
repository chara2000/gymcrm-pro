const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? 
      walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

const targetDir = 'c:\\Users\\juanc\\Desktop\\CRM\\CRM GYM\\gymcrm-pro\\src';
const issues = [];

walkDir(targetDir, (filePath) => {
  if (!filePath.endsWith('.ts') && !filePath.endsWith('.tsx')) return;
  
  const content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('.from(')) return;
  
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('.from(')) {
      // Look ahead up to 15 lines to find if there's a filter for gimnasio_id
      let found = false;
      for (let j = i; j < Math.min(i + 15, lines.length); j++) {
        if (lines[j].includes('gimnasio_id') || lines[j].includes('gId') || lines[j].includes('gimnasioId') || lines[j].includes('session.gimnasio_id')) {
          found = true;
          break;
        }
        if (lines[j].includes('await ') && j !== i && !lines[j].includes('.from')) {
           // We reached the await execution, stop looking
           break;
        }
      }
      
      // Also check if the table is one of the global tables that don't need it
      const globalTables = ['perfiles', 'roles', 'tipos_clase'];
      const isGlobal = globalTables.some(t => lines[i].includes(t));
      
      if (!found && !isGlobal && !lines[i].includes('insert(') && !lines[i].includes('.delete(') && !lines[i].includes('.upsert(')) {
          issues.push(`${filePath}:${i+1} -> ${lines[i].trim()}`);
      }
    }
  }
});

fs.writeFileSync('c:\\Users\\juanc\\Desktop\\CRM\\CRM GYM\\gymcrm-pro\\audit_results.txt', issues.join('\n'));
console.log(`Found ${issues.length} potential missing filters`);
