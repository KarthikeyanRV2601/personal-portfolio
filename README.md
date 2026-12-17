# Karthikeyan R. V. — Portfolio

I build full-stack products and AI workflows. This is my portfolio, built with Next.js, React, and TypeScript.

**[Live portfolio](https://karthikeyan-r-v-portfolio.netlify.app/)** · [Selected work](https://karthikeyan-r-v-portfolio.netlify.app/#projects) · [Résumé](public/KarthikeyanRV_Resume.pdf)

[![Desktop homepage with an interactive knot drawn in blue and silver threads](docs/screenshots/desktop-home.jpg)](https://karthikeyan-r-v-portfolio.netlify.app/)

## Mobile walkthrough

I captured these screens in Chrome at 390 × 844 CSS pixels and placed them in iPhone mockups. Select a phone to open its original screenshot, or [view all six together](docs/screenshots/mobile-preview.jpg).

<table>
  <tr>
    <th>Home</th>
    <th>Selected work</th>
    <th>About</th>
  </tr>
  <tr>
    <td><a href="docs/screenshots/mobile/mobile-home.jpg"><img src="docs/screenshots/mobile-home-iphone.png" width="250" alt="Dark homepage with the animated blue knot"></a></td>
    <td><a href="docs/screenshots/mobile/mobile-projects.jpg"><img src="docs/screenshots/mobile-projects-iphone.png" width="250" alt="The Daily Supply with the project picker and image controls"></a></td>
    <td><a href="docs/screenshots/mobile/mobile-about.jpg"><img src="docs/screenshots/mobile-about-iphone.png" width="250" alt="About section with a small television portrait"></a></td>
  </tr>
  <tr>
    <th>AI skills</th>
    <th>Assistant</th>
    <th>Light theme</th>
  </tr>
  <tr>
    <td><a href="docs/screenshots/mobile/mobile-skills.jpg"><img src="docs/screenshots/mobile-skills-iphone.png" width="250" alt="Expanded Agentic AI and retrieval skills"></a></td>
    <td><a href="docs/screenshots/mobile/mobile-chat.jpg"><img src="docs/screenshots/mobile-chat-iphone.png" width="250" alt="Gemini portfolio assistant with suggested questions"></a></td>
    <td><a href="docs/screenshots/mobile/mobile-light.jpg"><img src="docs/screenshots/mobile-light-iphone.png" width="250" alt="Light homepage with the blue knot"></a></td>
  </tr>
</table>

## Selected work

Hover over a project or use the arrow keys to switch previews. On mobile, choose a project from the menu above the gallery. Select any screenshot to see it at full size.

[![Desktop project gallery with The Daily Supply selected and all seven projects listed](docs/screenshots/desktop-projects.jpg)](https://karthikeyan-r-v-portfolio.netlify.app/#projects)

[The Daily Supply](https://github.com/KarthikeyanRV2601/agentic-ai-commerce) comes first. The storefront and shopping assistant share a bag, so you can add items in chat and review them at checkout. The Python and SQLite demo also covers coupons and reporting. Payments are simulated. [See where the gallery images came from](docs/daily-supply-media.md).

## Design

The [animated knot](src/app/_portfolio/Thread.tsx) uses the Canvas API. It responds to the pointer, pauses offscreen, and respects reduced motion. The homepage uses locally hosted [DM Sans](src/app/fonts/dmsans-OFL.txt) and a system serif for the italic text.

To refresh the phone gallery, replace the six [mobile captures](docs/screenshots/mobile) and run `node scripts/render-phone-mockups.mjs` after installing dependencies.

## Run locally

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Add your Gemini API key to `GEMINI_API_KEY` in `.env.local`. Never use a `NEXT_PUBLIC_` prefix or commit that file. The template is safe to commit; real environment files remain ignored. Restart the server after changing environment values. Open [localhost:3000](http://localhost:3000).

## Portfolio assistant

The **Ask about my work** button opens the chat. The model can:

- Search actual skills, experience, projects, and education from the portfolio JSON files.
- Select a section or project and offer a button that scrolls to and highlights it.
- Offer the current résumé PDF.
- Answer follow-up questions within a five-question conversation.

Example: **Show me his AI projects** → server retrieves matching portfolio records → Gemini can call `search_portfolio` for more evidence → calls `prepare_project_link` → answers with source references and a **View Vortex AI** button. Navigation occurs when the visitor clicks the button. Workflow details show executed tool names, not hidden model reasoning.

This uses real Gemini inference through a server-side API route. It is not a canned chatbot. When no key is configured, it explicitly shows an offline state with working portfolio links. Conversations stay in page memory and clear on reload; each submitted conversation is sent to Google Gemini. No analytics or server-side conversation storage is added. Avoid submitting private information. Google's free-tier data terms apply.

### Configuration and free-tier use

Default model: `gemini-3.1-flash-lite`. `GEMINI_MODEL` can select another compatible text/function-calling Gemini model available to your project. No automatic model fallback, paid grounding/search, embeddings service, vector database, or new runtime dependency is used.

The model is listed with free input/output tokens for eligible projects in [Google's pricing documentation](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite). Free access and quotas depend on your Google project and can change. To keep model API charges at zero, use a project that remains on Google's Free tier. This code cannot enforce your Google billing configuration or guarantee free hosting.

Application safeguards:

- Maximum 1,200 characters per question, nine messages per request, and 10,000 history characters.
- Maximum four model calls and six tool calls per question, with a 25-second server timeout.
- At most 1,400 output tokens per model call.
- Best-effort limits of eight chat requests per minute, two concurrent requests, and 60 model calls per UTC day **per running server process**.
- Model calls count toward limits even if the provider rejects them. No automatic retries on quota errors.
- Validated tool arguments; page navigation is restricted to known sections and project IDs. No arbitrary URL fetching, code execution, email sending, or form submission.
- Plain-text/limited inline formatting rendered through React, never raw model HTML.

The in-memory counters reset on process restarts and do not coordinate across serverless instances. They are protective throttles, **not a deployment-wide spending cap**. Provider project quotas are the backstop; a public site with substantial traffic should add a shared rate-limit store and abuse protection before increasing quotas.

Set `PORTFOLIO_CHAT_ENABLED=false` to turn inference off. No keys or raw provider errors are returned by the API.

### Deploy

Use a Node-capable Next.js host, such as Vercel or a server running `npm run build && npm start`. Add the same server-side environment values in the host's settings and redeploy. The assistant and contact form require server-side API routes; static-only hosting cannot run them. Hosting plan limits are separate from Gemini limits.

## Content

- `src/app/data/skills.json`: grouped skills; AI and retrieval appear first.
- `src/app/data/project.json`: project descriptions and galleries.
- `src/app/data/experience.json`: employment history.
- `src/app/data/resume.json`: education, certifications, and résumé content.
- `public/KarthikeyanRV_Resume.pdf`: downloadable résumé.
- `src/app/data/blogs.json` retains the blog content while the blog section is hidden.

## Contact form

Set these server-only values in `.env.local` for local use and in the production [Netlify environment variables](https://docs.netlify.com/build/environment-variables/overview/) with the Functions scope. Restart locally or redeploy after changes.

- `EMAIL_USER` is the full Gmail sender address.
- `EMAIL_PASS` is a [Google app password](https://support.google.com/accounts/answer/185833?hl=en) for that account. Enable two-step verification first. Keep the password out of Git and browser code.

`GET /api/sendEmail` reports only whether the settings are present. It does not test Gmail authentication or send mail. The form sends one message to `contactEmail` in `src/app/data/contactPage.json`. Reply goes to the visitor. If the settings are missing, the form opens a draft for the visitor to send in their own email app. A failed submission preserves the draft.

## Validation

```bash
npm run lint
npm run test:contact
npm run test:chat
npm run build -- --webpack
```

Webpack is available for environments where Turbopack workers cannot bind their internal ports. Tests use controlled provider responses; live validation additionally requires a valid Gemini key and remaining provider quota.
