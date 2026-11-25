const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function urlToBase64(url) {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer).toString('base64');
}

async function analyze() {
  const urls = [
    "https://i.ibb.co/FLpSV2d4/Prancheta-11-2x-1.png",
    "https://i.ibb.co/Psvg1QYy/Prancheta-10-2x-1.png",
    "https://i.ibb.co/n8mvJJRR/Prancheta-3-2x-1.png",
    "https://i.ibb.co/Y73nJfmf/Prancheta-9-2x-1.png",
    "https://i.ibb.co/1G3pD4Vx/Prancheta-1-2x-1.png"
  ];

  for (let i = 0; i < urls.length; i++) {
    console.log(`\nAnalyzing Image ${i + 1}: ${urls[i]}`);
    try {
      const b64 = await urlToBase64(urls[i]);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { text: "Extract all text from this menu image, including item names, descriptions, options, and prices. Format it clearly." },
          { inlineData: { mimeType: 'image/png', data: b64 } }
        ]
      });
      console.log(response.text);
    } catch (e) {
      console.error(e);
    }
  }
}

analyze();
