# GREENROOT

A multilingual organic farming chatbot with Telugu as the default language. Typed questions stay silent. Microphone questions can receive spoken replies using the browser's available voices.

## Run locally on Windows

Install Node.js 22 or 24 with npm. Open Command Prompt in the folder containing package.json.

```cmd
npm ci
copy .env.example .env
notepad .env
```

Set GEMINI_API_KEY in the local .env file, save it and run `npm start`. Open http://localhost:3000. On macOS or Linux use `cp .env.example .env` and your preferred editor.

## Voice

Use localhost or HTTPS and allow microphone access. In Settings choose the language, select a voice and click Test voice. Voice quality and speech recognition support depend on your browser and device. The voice logic is in public/voice.js.

## Account features

Login, profiles, farming records and saved chats use the existing Supabase project configured in public/login.html, public/dashboard.html and public/index.html. A separate deployment should use your own Supabase project URL and publishable key in those files. Configure authentication and the profiles, farming_records and chat_messages tables with appropriate user access policies. Database contents and schema exports are not included.

## Hosting

Use a Node.js service with npm ci and npm start. Set GEMINI_API_KEY in the hosting provider's environment settings. The server reads PORT or defaults to 3000. Check /api/health after starting.

Keep .env and deployment credentials private. Review the Supabase configuration and access policies before making the repository public.


Brand asset: `public/greenroot-logo.webp` is the official GreenRoot logo supplied by the project owner. It is used on the home, login, dashboard and settings pages, and as the site favicon.
