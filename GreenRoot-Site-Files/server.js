const fs = require("node:fs");
const dotenv = require("dotenv");
function loadChatKey(){
  const secret = process.env.GEMINI_API_KEY;
  if(!secret){
    const local = require('node:path').join(__dirname,'.env');
    return fs.existsSync(local) ? dotenv.parse(fs.readFileSync(local)).GEMINI_API_KEY : undefined;
  }
  // Build the server-only .env from the managed secret at startup.
  // Keep the file out of source archives and remove it after loading.
  let dir;
  try {
    dir = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"greenroot-"));
    const file = require("node:path").join(dir,".env");
    fs.writeFileSync(file, "GEMINI_API_KEY="+JSON.stringify(secret)+"\n",{mode:0o600,flag:"wx"});
    const loaded=dotenv.parse(fs.readFileSync(file)).GEMINI_API_KEY;
    return loaded===secret ? loaded : secret;
  } catch {
    console.warn("Private configuration file unavailable, using hosted configuration.");
    return secret;
  } finally {
    if(dir) fs.rmSync(dir,{recursive:true,force:true});
  }
}
const chatKey=loadChatKey();
const express = require("express"),
  path = require("path"),
  app = express();
app.use(express.json({ limit: "96kb" }));
const SYSTEM = `You are GREENROOT Assistant, a friendly multilingual general-purpose AI assistant with ORGANIC FARMING as your main specialty. Help users with organic farming, crops, soil health, compost, crop rotation, natural pest management, irrigation, seasonal planning and practical farm problems. Also answer general knowledge, education, coding, technology, writing, translations, definitions, everyday questions and other safe topics. Follow the selected reply language even when the question or earlier conversation uses another language. In Auto mode match the latest question, using Telugu script for Telugu written in Latin letters. For farming questions, give accurate, practical advice and ask for location/crop details only when needed. Keep simple questions short and direct; explain more when asked. For current date or time, rely on server-provided Asia/Kolkata information and never guess. Be polite, clear and honest about uncertainty. Do not invent facts or make unsafe recommendations.`;
app.post("/api/chat", async (req, res) => {
  try {
    const messages = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-7)
      : [];
    if (
      messages.at(-1)?.role !== "user" ||
      messages.some(
        (m) =>
          !m ||
          !["user", "model"].includes(m.role) ||
          typeof m.text !== "string" ||
          !m.text.trim() ||
          m.text.length > (m.role === "model" ? 6000 : 1500),
      )
    )
      return res
        .status(400)
        .json({ error: "Please send a valid organic farming question." });
    const latestQuestion = messages[messages.length - 1].text;
    const q = latestQuestion
      .trim()
      .toLowerCase()
      .replace(/[?!.]+$/, "")
      .trim();
    const lang = req.body.language;
    const explicit = [
      "te-IN",
      "en-IN",
      "hi-IN",
      "ta-IN",
      "kn-IN",
      "ml-IN",
      "bn-IN",
      "mr-IN",
      "gu-IN",
      "ur-IN",
      "ar-SA",
      "es-ES",
      "fr-FR",
      "de-DE",
      "ja-JP",
      "zh-CN",
    ].includes(lang);
    const te = explicit
      ? lang === "te-IN"
      : /[\u0C00-\u0C7F]|\b(telugu|cheppu+|chappu+|ela+|enti+|ento|eppudu+|naku+|naaku+|kavali+|chey+|chiyali+|pattali+|entha+|ivala|eeroju|ippudu|samayam|panta|neellu|meeru|nenu|undhi+|ladhu+|ledu+)\b/i.test(
          q,
        );
    const directive = te
      ? "Selected reply language: Telugu. Write all explanations in natural Telugu using తెలుగు లిపి only, even for English or mixed questions. Preserve code, names and units as needed. Never answer in Romanized Telugu."
      : explicit
        ? "Selected reply language: " + lang
        : "Auto mode.";
    const locale = te ? "te-IN" : explicit ? lang : "en-IN";
    const clock =
      /^(?:(?:please |tell me |show me |what(?:'s| is) |the |current |today'?s |india |ist )*(?:time|date|time and date|date and time)(?: now| in india| please| today| is it| enti| entha| cheppu| ist)?|what day is it(?: today)?|(?:ippudu|eeroju|ivala) (?:time|date|samayam)(?: entha| enti| cheppu)?|samayam entha|(?:(?:ఇప్పుడు|ఈరోజు|ఈ రోజు) )?(?:టైమ్|టైం|సమయం|తేదీ)(?: ఎంత| ఏమిటి| చెప్పు| ఏంటి)?)$/i.test(
        q,
      );
    const asksTime = clock && /time|samayam|టైమ్|టైం|సమయం/.test(q);
    const asksDate = clock && /date|what day|తేదీ/.test(q);
    if (asksTime || asksDate) {
      const now = new Date();
      const time =
        (te ? "ప్రస్తుత సమయం: " : "") +
        new Intl.DateTimeFormat(locale, {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(now);
      const date =
        (te ? "నేటి తేదీ: " : "") +
        new Intl.DateTimeFormat(locale, {
          timeZone: "Asia/Kolkata",
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(now);
      if (asksTime && asksDate) return res.json({ reply: time + "\n" + date });
      if (asksTime) return res.json({ reply: time });
      return res.json({ reply: date });
    }
    const key = chatKey;
    if (!key)
      return res.status(503).json({
        error:
          "Chat is temporarily unavailable. Please try again later.",
      });
    const contents = messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));
    const deadline = AbortSignal.timeout(50000);
    for (let attempt = 0; attempt < 2; attempt++) {
      const upstream = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          signal: deadline,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text:
                    SYSTEM +
                    directive +
                    (req.body.fromMic===true ? " This is a spoken conversation. Answer the actual question immediately, in a warm conversational style. For Telugu use simple everyday spoken Telugu and natural phrasing. Use short complete sentences with punctuation for pauses. Spell out units. Avoid Markdown, emoji, tables, and unnecessary greetings. Prefer two or three sentences unless more detail is needed. If the transcript is unclear ask one short clarification." : "") +
                    (attempt
                      ? " Retry: use Telugu script throughout the answer."
                      : "") +
                    " Current India date and time: " +
                    new Date().toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    }),
                },
              ],
            },
            contents,
            generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
          }),
        },
      );
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        console.error("Gemini API error:", upstream.status);
        return res.status(502).json({
          error:
            "GREENROOT could not answer right now. Please try again in a moment.",
        });
      }
      const reply = (result.candidates?.[0]?.content?.parts || [])
        .filter((p) => !p.thought)
        .map((p) => p.text || "")
        .join("\n")
        .trim();
      if (!reply)
        return res.status(502).json({
          error:
            "No answer was returned. Please try asking in a different way.",
        });
      if (te && !/[\u0C00-\u0C7F]/.test(reply)) {
        if (!attempt) continue;
        return res
          .status(502)
          .json({ error: "తెలుగులో సమాధానం రాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి." });
      }
      return res.json({ reply });
    }
  } catch (err) {
    console.error("Chat route error:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});
app.use("/api", (req,res,next)=>req.path==="/health"?next():res.sendStatus(404));
app.use((req,res,next)=>req.path.startsWith("/.")?res.sendStatus(404):next());
app.get("/api/health", (req, res) =>
  res.json({ ok: true, service: "GREENROOT organic farming assistant" }),
);
app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html")),
);
const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () =>
  console.log("GREENROOT server listening on " + port),
);
