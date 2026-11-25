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

  // Change bg-gray-50 / bg-gray-100 / bg-gray-150 / bg-zinc-50 etc. to pink-mode counterparts.
  content = content.replace(/bg-gray-50/g, 'bg-pink-50');
  content = content.replace(/bg-zinc-50/g, 'bg-pink-50');
  content = content.replace(/bg-orange-50/g, 'bg-pink-50');
  
  content = content.replace(/bg-gray-100/g, 'bg-white');
  content = content.replace(/bg-zinc-100/g, 'bg-white');
  
  // Actually bg-gray-150 is a custom tailwind we had
  content = content.replace(/bg-gray-150/g, 'bg-pink-100');
  
  // Swap border colors to softer pinks 
  content = content.replace(/border-gray-100/g, 'border-pink-100');
  content = content.replace(/border-gray-200/g, 'border-pink-200');
  content = content.replace(/border-gray-150/g, 'border-pink-100');
  content = content.replace(/border-zinc-200/g, 'border-pink-200');

  // Change generic text off-black/gray colors to softer tones if we want, 
  // but text-gray-800 usually looks good. text-gray-900 -> text-neutral-800? 
  // The user says Rosa Choque/Neon for letters/contrast. The primary "pink" is pink-600.
  // There are some 'text-gray-500' -> let's map them to 'text-pink-900/60' maybe? No, let's keep text-gray-500.

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
  }
});
