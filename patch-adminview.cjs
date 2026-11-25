const fs = require('fs');
let content = fs.readFileSync('src/components/AdminView.tsx', 'utf8');

// Add import
if (!content.includes('AdminStorageTools')) {
  content = content.replace(
    'import AdminChatView from "./AdminChatView";',
    'import AdminChatView from "./AdminChatView";\nimport AdminStorageTools from "./AdminStorageTools";'
  );
}

// Update ActiveAdminTab type if it's there
// Actually, `handleTabChange = (tab: "orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage") =>`
content = content.replace(
  `const handleTabChange = (tab: "orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat") =>`,
  `const handleTabChange = (tab: "orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage") =>`
);

// Add tab button
const navSearch = `<button
            onClick={() => handleTabChange("chat")}
            className={\`px-3 sm:px-5 py-2 sm:py-3 font-bold text-[10px] sm:text-xs rounded-xl flex items-center space-x-1.5 transition-all duration-200 whitespace-nowrap \${activeAdminTab === 'chat' ? 'bg-white text-pink-600 shadow-sm' : 'text-pink-100 hover:bg-white/10'}\`}
          >
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Chat ({unreadChatCount})</span>
          </button>`;

const navReplace = `<button
            onClick={() => handleTabChange("chat")}
            className={\`px-3 sm:px-5 py-2 sm:py-3 font-bold text-[10px] sm:text-xs rounded-xl flex items-center space-x-1.5 transition-all duration-200 whitespace-nowrap \${activeAdminTab === 'chat' ? 'bg-white text-pink-600 shadow-sm' : 'text-pink-100 hover:bg-white/10'}\`}
          >
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Chat ({unreadChatCount})</span>
          </button>
          <button
            onClick={() => handleTabChange("storage")}
            className={\`px-3 sm:px-5 py-2 sm:py-3 font-bold text-[10px] sm:text-xs rounded-xl flex items-center space-x-1.5 transition-all duration-200 whitespace-nowrap \${activeAdminTab === 'storage' ? 'bg-white text-pink-600 shadow-sm' : 'text-pink-100 hover:bg-white/10'}\`}
          >
            <Database className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Auditoria Storage</span>
          </button>`;

content = content.replace(navSearch, navReplace);

// Render the component
const renderSearch = `{activeAdminTab === 'chat' && (
          <AdminChatView supabase={supabaseService} />
        )}`;

const renderReplace = `{activeAdminTab === 'chat' && (
          <AdminChatView supabase={supabaseService} />
        )}
        
        {activeAdminTab === 'storage' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-gray-800 font-sans tracking-tight leading-tight">Auditoria de Storage</h2>
                  <p className="text-xs text-gray-500 font-bold">Gerencie espaços e encontre arquivos pesados ou órfãos</p>
                </div>
             </div>
             <AdminStorageTools supabaseService={supabaseService} />
          </div>
        )}`;

content = content.replace(renderSearch, renderReplace);

fs.writeFileSync('src/components/AdminView.tsx', content);
