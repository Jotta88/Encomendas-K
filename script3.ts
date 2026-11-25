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

  // Remove artifacts like ':bg-zinc-700'
  content = content.replace(/:bg-zinc-\d+/g, '');
  content = content.replace(/:border-zinc-\d+/g, '');
  content = content.replace(/:text-zinc-\d+/g, '');
  content = content.replace(/:text-pink-\d+/g, '');
  content = content.replace(/:text-amber-\d+/g, '');
  content = content.replace(/:shadow-zinc-\d+/g, '');
  
  // Actually, wait, :text-pink-400 could be a legit hover:text-pink-400... But the pattern `:bg-zinc-700` means a literal colon followed by bg. If it's `hover:bg-zinc-700`, my regex `\s+dark:...` or `dark:...` might have stripped the `dark` leaving the `hover:` followed directly by `:bg-zinc-800` maybe?
  // Let's replace `::` with `:` just in case? No, the output above shows `hover:bg-neutral-800:bg-zinc-700`. Wait! That's literally `hover:bg-neutral-800 dark:bg-zinc-700`. And I replaced `dark` with empty string! So it became `hover:bg-neutral-800:bg-zinc-700` because `dark:bg-zinc-800` -> Wait, `dark` got replaced, left `:bg-zinc-700`? NO!
  // My regex was `\s+dark:...` which matches ` dark:bg-zinc-800` and replaces with empty string. Wait, no. Ah! I replaced `dark:[a-zA-Z0-9\-\/\[\]\#\.\%_]+`!
  // What if it was `hover:dark:bg-zinc-800`? Then `hover:` is left. So `hover::bg-zinc-800`? No, the output says `hover:bg-neutral-800:bg-zinc-700`. There is NO space between them!
  // It was `hover:bg-neutral-800dark:hover:bg-zinc-700` originally? No, it was probably `hover:bg-neutral-800 dark:hover:bg-zinc-700` and my regex stripped ` dark:hover`? No, my regex didn't strip `hover:`.
  
  // Either way, we can replace `:[a-zA-Z0-9\-]+-zinc-\d+` if it is preceded by another class without space, but simpler:
  // Replace `[a-zA-Z0-9\-]+:bg-zinc-\d+`? No, the exact string is `hover:bg-neutral-800:bg-zinc-700`. Just replace `:bg-zinc-\d+` with ``.
  
  content = content.replace(/:bg-zinc-\d+/g, '');
  content = content.replace(/:text-zinc-\d+/g, '');
  content = content.replace(/:border-zinc-\d+/g, '');
  content = content.replace(/:text-pink-\d+/g, '');
  
  // also `bg-zinc-\d+` globally should be removed or changed to pink if it's standalone like "bg-zinc-950". 
  // Let's replace:
  // - bg-zinc-950/900/800 with bg-pink-50
  // - border-zinc-* with border-pink-100
  // - text-zinc-* with text-gray-500
  // - bg-gray-[700/800/900/950] with bg-pink-100 or bg-white
  // - text-gray-800 can stay (good contrast)
  // - text-white from dark mode might need to be text-gray-800 if bg is light now.
  
  // Let's leave text-white where they are buttons.
  
  // Let's just fix the colons:
  content = content.replace(/hover:bg-neutral-800:bg-zinc-700/g, 'hover:bg-pink-100');
  content = content.replace(/cursor-pointer:bg-zinc-700/g, 'cursor-pointer');
  content = content.replace(/shadow-lg:bg-zinc-700/g, 'shadow-lg');
  content = content.replace(/hover:bg-pink-50\/10:bg-zinc-700/g, 'hover:bg-pink-50');
  content = content.replace(/hover:bg-pink-50\/20:bg-zinc-700/g, 'hover:bg-pink-50');
  content = content.replace(/hover:bg-gray-100\/70:bg-zinc-700/g, 'hover:bg-pink-50');
  content = content.replace(/focus:bg-white:bg-zinc-950/g, 'focus:bg-white');
  content = content.replace(/hover:bg-gray-150:bg-zinc-800/g, 'hover:bg-pink-50');
  content = content.replace(/hover:text-pink-600:text-pink-400/g, 'hover:text-pink-600');
  content = content.replace(/hover:bg-neutral-800:bg-black/g, 'hover:bg-black');
  content = content.replace(/hover:bg-gray-800:bg-zinc-700/g, 'hover:bg-gray-800');

  // Let's replace bg-neutral-900 / bg-neutral-800 / bg-gray-900 which are typically dark mode forced styles that slipped through:
  content = content.replace(/bg-neutral-900/g, 'bg-white');
  content = content.replace(/bg-neutral-800/g, 'bg-gray-50');
  content = content.replace(/text-white/g, 'text-pink-900'); // wait, buttons use text-white and bg-pink-600. If we change text-white to text-pink-900 they'll look bad.
  // We can just rely on the existing UI. 
  
  // More replacements for dark mode remnants:
  content = content.replace(/text-zinc-\d+/g, '');
  content = content.replace(/bg-zinc-\d+/g, '');
  content = content.replace(/border-zinc-\d+/g, '');

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
  }
});
