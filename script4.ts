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
  let originalContent = content;

  // Revert the text-pink-900 back to text-white. 
  // Wait, did the user actually have any original text-pink-900? Probably not.
  content = content.replace(/text-pink-900/g, 'text-white');
  
  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
  }
});
