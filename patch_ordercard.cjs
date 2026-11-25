const fs = require('fs');
let code = fs.readFileSync('src/components/OrderCard.tsx', 'utf8');

const regexItems = /const items: \{ type: "torta" \| "empadao" \| "box"; label: string \}\[\] = \[\];/;
code = code.replace(regexItems, 'const items: { type: "torta" | "empadao" | "box" | "tortaSalgada" | "miniBolo" | "miniSalgados"; label: string }[] = [];');

const itemLogicRegex = /if \(order\.hasBox\) \{\s*items\.push\(\{\s*type: "box",\s*label: \`Festa na Box \$\{order\.boxTam \|\| "M"\} - Ninho c\/ \$\{order\.boxSabor \|\| "Nutella"\}\`\s*\}\);\s*\}/;
const newItemLogic = `if (order.hasBox) {
    items.push({
      type: "box",
      label: \`Festa na Box \${order.boxTam || "M"} - Ninho c/ \${order.boxSabor || "Nutella"}\`
    });
  }
  
  if (order.hasMiniBolo) {
    items.push({
      type: "miniBolo",
      label: \`Mini Bolo \${order.miniBoloTipo} - Massa \${order.miniBoloMassa}\`
    });
  }

  if (order.hasTortaSalgada) {
    items.push({
      type: "tortaSalgada",
      label: \`Torta Salgada \${order.tortaSalgadaTamanho || "P"} (\${order.tortaSalgadaSabor || "Frango"})\`
    });
  }

  if (order.hasMiniSalgados) {
    items.push({
      type: "miniSalgados",
      label: \`Mini Salgados (\${order.miniSalgadoQtd} un) - \${(order.miniSalgadoSabores || []).join(", ")}\`
    });
  }`;

code = code.replace(itemLogicRegex, newItemLogic);

const iconRegex = /\{item\.type === "box" && <Gift className="w-4 h-4 text-pink-600 shrink-0 mt-0\.5" \/>\}/;
const newIcons = `{item.type === "box" && <Gift className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />}
                {item.type === "miniBolo" && <Cake className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                {item.type === "tortaSalgada" && <ShoppingBag className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                {item.type === "miniSalgados" && <Gift className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}`;

code = code.replace(iconRegex, newIcons);
fs.writeFileSync('src/components/OrderCard.tsx', code);
