# Zhixue AI

Zhixue AI is a learning workspace with a document sidebar, a chat view, and a source reference panel. The static site includes a sample conversation, interactive quiz, and source excerpts.

## Run locally

Use Node.js 24 and run these commands from `frontend`.

```powershell
npm.cmd ci
npm.cmd run dev
```

To test the production build, run `npm.cmd run build` and `npm.cmd run preview`. Open the address printed by Vite, including the `/zhixue-ai/` path.

## GitHub Pages

Select **GitHub Actions** as the source in **Settings → Pages**. The workflow builds and deploys on pushes to `main` and can also be run manually from that branch.

PDF.js extracts each PDF page in the browser. Click an uploaded PDF to browse its pages. Uploading the same filename again replaces it for the current subject. Original local files and extracted pages are saved in this browser's IndexedDB and restored on the same site when you return. Scanned pages require a text layer from OCR before they can be searched.

Use the new conversation button to start a blank chat in the current subject. The first message names the conversation. The active subject, conversation, learning mode, and unsent draft are restored on the same site in this browser. Conversation history also lets you switch subjects or delete a chat. If the browser blocks storage or runs out of space, the page shows a warning.

The subject menu starts with 数据结构 and 计网. Create, rename, or remove subjects from the menu. Subject settings persist in the browser, and a renamed subject keeps its documents and conversations. History shows the current subject by default and can be switched to all subjects.

Use **API 设置** to save an OpenAI-compatible base URL, API key, and model in this browser. When you send a question, the app sends the question and selected excerpts for the current subject to that endpoint. The endpoint must allow browser requests from the Pages origin, including the Authorization header. The demo can be used without an API key.

For a separately hosted Zhixue backend, set the repository Actions variable `VITE_ZHIXUE_API_BASE_URL` to its public HTTPS URL, and allow the Pages origin in its CORS configuration. Browser API settings take precedence. Keep deployment credentials out of Vite variables.
