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

  // Replace ternary: isDarkMode ? "A" : "B"  -> "B"
  // Needs to handle template literals, double quotes, single quotes.
  // Actually, sometimes it's inside template literal: `${isDarkMode ? "bg-zinc-100" : "bg-white"}` -> `bg-white` (no quotes inside template literal!)
  
  // 1. `${isDarkMode ? "A" : "B"}` -> `B` (inside template string)
  content = content.replace(/\$\{isDarkMode\s*\?\s*["']([^"']*)["']\s*:\s*["']([^"']*)["']\}/g, '$2');
  
  // 2. isDarkMode ? "A" : "B"  -> "B" (standalone)
  content = content.replace(/isDarkMode\s*\?\s*["']([^"']*)["']\s*:\s*["']([^"']*)["']/g, '"$2"');
  
  // Remove prop declarations
  content = content.replace(/isDarkMode\s*:\s*boolean;?\s*\n?/g, '');
  content = content.replace(/isDarkMode\s*={isDarkMode}\s*/g, '');
  content = content.replace(/,\s*isDarkMode/g, '');
  content = content.replace(/isDarkMode\s*,\s*/g, '');
  
  // Replace white/orange light theme colors with the pink palette:
  // Rosa Claro / Pastel: bg-pink-50, bg-pink-100, border-pink-100
  // Rosa Choque / Neon: bg-pink-600, text-pink-600
  // Branco: bg-white
  // The user says "Tudo o que seja escuro (...) seja alterado para modo claro e use a paleta da karolicias"
  // So light mode is basically the foundation, but let's change "bg-orange-50" to "bg-pink-50".
  content = content.replace(/bg-orange-50/g, 'bg-pink-50');

  // Some components might still be using App's isDarkMode in their parameter lists: `({ ... isDarkMode ... })` is cleaned up, but what if there's `isDarkMode` typed without comma?
  content = content.replace(/isDarkMode\s*$/gm, '');

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
  }
});
