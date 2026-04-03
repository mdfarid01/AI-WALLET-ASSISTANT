# AI Wallet Assistant

Demo-ready MVP for sending Sepolia ETH with natural language:

- Next.js App Router + React
- Tailwind CSS
- MetaMask + ethers.js
- Gemini-powered payment parsing with regex fallback
- Voice input via the browser SpeechRecognition API

## Setup

1. Create `.env.local` from `.env.example`.
2. Install dependencies:

```bash
npm install
```

3. Start the app:

```bash
npm run dev
```

4. Open `http://localhost:3000`.

## Environment

- `GEMINI_API_KEY`: Gemini API key from Google AI Studio
- `GEMINI_MODEL`: Optional parser model override, defaults to `gemini-2.5-flash`

## Demo notes

- MetaMask is required.
- Sepolia testnet is the intended network.
- If the Gemini API key is missing or parsing fails, the app falls back to a regex parser for prompts like:

```text
Send 0.001 ETH to 0x1111111111111111111111111111111111111111
```

## Getting a free Gemini key

You can create a free Gemini API key in Google AI Studio:

- [Google AI Studio](https://aistudio.google.com/)
- [Gemini API quickstart](https://ai.google.dev/gemini-api/docs/quickstart)
- [Gemini pricing](https://ai.google.dev/pricing)
