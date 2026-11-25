const fs = require('fs');
let code = fs.readFileSync('src/components/EncomendaFormView.tsx', 'utf8');

const regexPayload = /hasMiniSalgados: !!miniSalgadoQtd,/g;
const newPayload = `
        hasMiniBolo: !!miniBoloTipo,
        miniBoloTipo: miniBoloTipo || null,
        miniBoloMassa: miniBoloMassa || null,
        miniBoloSabores: miniBoloSabores || [],
        hasTortaSalgada: !!tortaSalgadaTamanho,
        tortaSalgadaTamanho: tortaSalgadaTamanho || null,
        tortaSalgadaSabor: tortaSalgadaSabor || null,
        hasMiniSalgados: !!miniSalgadoQtd,`;

code = code.replace(regexPayload, newPayload);
fs.writeFileSync('src/components/EncomendaFormView.tsx', code);
