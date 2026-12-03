const { GoogleGenAI } = require("@google/genai");
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function queryAI(prompt, systemInstruction) {
  const models = [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest"
  ];
  
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            systemInstruction,
            temperature: 0.3,
          }
        });
        if (res && res.text) {
          return { text: res.text, model };
        }
      } catch (err) {
        // if 503 or transient error, retry briefly
        await new Promise(r => setTimeout(r, 400));
      }
    }
  }
  throw new Error("All models failed");
}

queryAI("Who was Alan Turing and why is he important? Explain in 2 sentences.", "You are CYPHER. Address user strictly as Sir or Master.")
  .then(res => console.log("PIPELINE RESULT:\nModel:", res.model, "\nAnswer:", res.text))
  .catch(err => console.error("PIPELINE FAILED:", err.message));
