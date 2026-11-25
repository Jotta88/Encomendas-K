const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regexComprovante = /(<h3 className="font-extrabold text-gray-800 text-sm border-b border-pink-100 pb-3 mb-4 flex items-center gap-1.5">\s*<CreditCard className="w-4.5 h-4.5 text-pink-500" \/>\s*5\. Comprovante de Pagamento)/g;

const newSections = `
        {/* SEÇÃO 6: MINI BOLO */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Cake className="w-4.5 h-4.5 text-pink-500" />
              6. Mini Bolo
            </h3>
            {miniBoloTipo && (
              <button 
                type="button" 
                onClick={() => {
                  setMiniBoloTipo("");
                  setMiniBoloMassa("");
                  setMiniBoloSabores([]);
                }}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>
          
          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Selecione o Mini Bolo:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { id: "1", label: "Mini Bolo 1", sub: "Tamanho único" },
                  { id: "2", label: "Mini Bolo 2", sub: "Tamanho único" }
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setMiniBoloTipo(b.id)}
                    className={\`p-2 border rounded-xl text-left cursor-pointer transition-all duration-150 \${
                      miniBoloTipo === b.id 
                        ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                        : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                    }\`}
                  >
                    <div className="font-bold">{b.label}</div>
                    <div className="text-[10px] opacity-70 leading-tight mt-0.5">{b.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {miniBoloTipo && (
              <>
                <div>
                  <label className="block mb-1.5">Massa do Mini Bolo:</label>
                  <div className="grid grid-cols-2 gap-2">
                    {["branca", "chocolate"].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMiniBoloMassa(m)}
                        className={\`py-2 border rounded-xl text-center cursor-pointer transition-all duration-150 \${
                          miniBoloMassa === m
                            ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs" 
                            : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                        }\`}
                      >
                        Massa {m.charAt(0).toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block mb-1.5">Sabores (Recheio):</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { id: "brigadeiro", label: "Brigadeiro" },
                      { id: "ninho", label: "Ninho" },
                      { id: "morango", label: "Morango" }
                    ].map((sab) => {
                      const isSelected = miniBoloSabores.includes(sab.id);
                      return (
                        <button
                          key={sab.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setMiniBoloSabores(miniBoloSabores.filter(s => s !== sab.id));
                            } else {
                              setMiniBoloSabores([sab.id]); // Just one flavor for simplicity
                            }
                          }}
                          className={\`p-2 border rounded-xl text-center cursor-pointer transition-all duration-150 \${
                            isSelected
                              ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                          }\`}
                        >
                          {sab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* SEÇÃO 7: TORTA SALGADA */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Gift className="w-4.5 h-4.5 text-pink-500" />
              7. Torta Salgada
            </h3>
            {tortaSalgadaTamanho && (
              <button 
                type="button" 
                onClick={() => {
                  setTortaSalgadaTamanho("");
                  setTortaSalgadaSabor("");
                }}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Tamanho da Torta Salgada:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "P", label: "Tamanho P", sub: "Aprox 1.5kg" },
                  { id: "M", label: "Tamanho M", sub: "Aprox 2.2kg" },
                  { id: "G", label: "Tamanho G", sub: "Aprox 4.0kg" }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTortaSalgadaTamanho(t.id)}
                    className={\`p-2 border rounded-xl text-left cursor-pointer transition-all duration-150 \${
                      tortaSalgadaTamanho === t.id 
                        ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                        : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                    }\`}
                  >
                    <div className="font-bold">{t.label}</div>
                    <div className="text-[10px] opacity-70 leading-tight mt-0.5">{t.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {tortaSalgadaTamanho && (
              <div>
                <label className="block mb-1.5">Sabor da Torta Salgada:</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "frango", label: "Frango c/ Catupiry" },
                    { id: "camarao", label: "Camarão" }
                  ].map((sab) => (
                    <button
                      key={sab.id}
                      type="button"
                      onClick={() => setTortaSalgadaSabor(sab.id)}
                      className={\`p-2.5 border rounded-xl text-left cursor-pointer transition-all duration-150 \${
                        tortaSalgadaSabor === sab.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs" 
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                      }\`}
                    >
                      {sab.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
`;

code = code.replace(regexComprovante, newSections + '\n        $1');
code = code.replace('5. Comprovante de Pagamento', '8. Comprovante de Pagamento');
fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
