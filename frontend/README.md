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

The app runs in demo mode by default. To connect a separately hosted HTTPS backend, set the repository Actions variable `VITE_ZHIXUE_API_BASE_URL` to its public base URL and allow the Pages origin in the backend's CORS configuration. The frontend puts this URL into the public bundle. Keep model credentials in the backend environment.
