# J.A.R.V.I.S. Voice Assistant Demo

A dark, responsive personal-assistant interface built with React. It supports typed chat, browser speech input and spoken replies, quick time/date answers, and session-only reminders.

## Run locally

Install the project dependencies and start the development server:

```bash
npm install
npm start
```

## Voice support

Voice input uses the browser's Web Speech recognition API and may require microphone permission and a secure context. Spoken replies use the browser's speech synthesis API. If speech recognition isn't supported, you can still use the text chat.

## Current capabilities

This is a frontend-only demo, not a connected AI assistant. It can respond to greetings, report the current date or time, and add or remove reminders held in the current page session. Open-ended AI answers, durable reminders, and integrations with other apps require a backend and are not included.
