import fs from 'fs';
import path from 'path';

function walk(dir: string) {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = dir + '/' + file;
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk('./src');
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let newContent = content.replace(/\s+dark:[a-zA-Z0-9\-\/\[\]\#\.\%_]+/g, '');
  newContent = newContent.replace(/dark:[a-zA-Z0-9\-\/\[\]\#\.\%_]+\s+/g, '');
  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    console.log('Processed', file);
  }
});
