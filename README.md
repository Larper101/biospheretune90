# BIOSPHERE AI — Interactive 3D Ecosystem Simulator

**BIOSPHERE AI** is an AI-powered interactive 3D tropical rainforest simulator designed for science classrooms and ecological exploration. Explore a living WebGL rainforest, inspect species and food-web relationships directly in 3D, run deterministic environmental experiments, watch live Recharts analytics update across simulated days, and collaborate with a server-backed Google Gemini AI Scientist.

> **Educational Model Disclaimer:** Numerical population trajectories are computed by a deterministic educational ecological simulation engine rather than real-world field telemetry. Gemini AI interprets natural-language experiments and explains actual simulation outputs.

---

## Core Features

- **Interactive 3D Rainforest Environment (`Three.js` + `React Three Fiber` + `Drei`)**
  - Procedural terrain with hills, soil/moss vertex shading, river valley carving, boulders, and fallen mossy logs.
  - Custom GLSL animated flowing river whose height, width, and flow speed respond to water availability and rainfall.
  - Instanced tropical canopy trees, swaying grass blades, ferns, and interactive flowering Heliconia clusters.
  - Animated clickable wildlife: Morpho butterflies & orchid bees, Scarlet canopy birds, Emerald river frogs, Rainforest capybaras, Amazonian jaguars, Bioluminescent fungi decomposers, and dynamic invasive species.
  - Dynamic day/night cycle, canopy sunbeams, atmospheric fireflies/pollen, and rainfall particles.
- **Deterministic Ecological Simulation Engine**
  - Models trophic interactions across Flowering Plants, Pollinating Insects, Herbivores, Small Predators, Larger Predators, Decomposers, and optional Invasive Species.
  - Bounded carrying capacities, nutrient recycling, pollination dependency, and reproducible multi-day progression.
- **Experiment Lab & Time Machine**
  - Run **8 built-in Preset Experiments** completely offline with zero API key required.
  - Describe custom natural-language experiments (e.g., *"What would happen if all the bees disappeared for 30 days?"*) validated by Gemini into strict JSON operations.
  - Fast-forward time (`+1d`, `+7d`, `+30d`, `+100d`) or play continuously at `1x`, `2x`, or `5x` speed.
- **Gemini AI Scientist (`@google/genai` Server API Routes)**
  - Secure server-side routes (`/api/ai/interpret-experiment`, `/api/ai/analyze`, `/api/ai/scientist`, `/api/ai/report`) reading `GEMINI_API_KEY` from server environment variables.
  - Grounded strictly in real-time simulation data supplied to the API.
- **Environmental Analytics & Print-Ready Reports**
  - 8 live ecological KPIs + 5 Recharts visualizations (Population Over Time, Species Comparisons, Plant Health & Water, Predator–Prey Dynamics, Biodiversity & Stability).
  - Print-friendly Experiment Report generator with local browser report history.
- **Optional Voice Interaction**
  - Browser Web Speech API voice commands for experiments and Research Lab questions, plus optional Speech Synthesis read-aloud with full text fallback.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Glassmorphic Observatory Theme
- **3D Engine:** Three.js + React Three Fiber + Drei
- **AI Integration:** Google Gemini API via official `@google/genai` SDK
- **Data Visualization:** Recharts
- **Icons:** Lucide React

---

## Local Installation & Setup

### 1. Prerequisites
- Node.js **20+** (or 22+/24+) and `npm`

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Gemini API Key (Optional for Presets, Required for Custom AI Features)
Create a `.env.local` file in the project root by copying `.env.example`:
```bash
cp .env.example .env.local
```
Edit `.env.local` and set your Google Gemini API key (available from Google AI Studio):
```env
GEMINI_API_KEY=your_actual_gemini_api_key
```
> **Security Note:** Never prefix this variable with `NEXT_PUBLIC_`. All Gemini requests execute exclusively inside Next.js server Route Handlers (`src/app/api/ai/*`). Preset experiments, the 3D rainforest, analytics charts, and local scientific reports continue working even if `GEMINI_API_KEY` is omitted.

### 4. Start Local Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Verify Production Build Locally
```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Uploading to GitHub

1. Ensure `.env` and `.env.local` are **never** committed (already excluded by `.gitignore`). `.env.example` should remain tracked.
2. Initialize Git (if not already initialized) and push to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial release: BIOSPHERE AI 3D Ecosystem Simulator"
   git branch -M main
   git remote add origin https://github.com/<your-username>/biosphere-ai.git
   git push -u origin main
   ```

---

## Deploying Publicly to Vercel (For Classroom Demonstration)

Preview deployments on Vercel can require team/account sign-in depending on account settings. To share a **public URL** that your teacher and classmates can open without logging in:

1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import your `biosphere-ai` GitHub repository.
3. Keep the default **Next.js** framework preset (`Build Command: npm run build`, `Output Directory: .next`).
4. Expand **Environment Variables** and add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** your Gemini API key
   - **Environments:** check **Production** (and Preview if desired).
5. Click **Deploy**.
6. Once the deployment finishes, open your Vercel project dashboard and locate the **Production Deployment Domain** (typically `https://<project-name>.vercel.app`, shown under **Domains** with a **Production** badge).
7. Confirm the project's **Deployment Protection** setting allows public access on Production (Vercel **Production** `.vercel.app` URLs are public by default unless Vercel Authentication / Password Protection is explicitly enabled in Project Settings → Deployment Protection).
8. Share that **Production** `.vercel.app` URL—do not share a protected preview deployment link.

---

## Troubleshooting

- **AI features say `GEMINI_API_KEY` is not configured:**
  - Locally: confirm `.env.local` exists at the repository root and restart `npm run dev`.
  - On Vercel: verify `GEMINI_API_KEY` is saved under **Production** Environment Variables and trigger a **Redeploy** so the serverless routes pick up the new variable.
- **3D scene appears blank or sluggish on older laptops:**
  - Open **Settings** inside the app and switch **3D Rendering Quality** from `High` to `Balanced`, or ensure hardware acceleration is enabled in your browser.
- **Voice microphone button is disabled:**
  - Speech Recognition (`SpeechRecognition` / `webkitSpeechRecognition`) is supported primarily in Chromium-based browsers (Chrome, Edge) over `https://` or `localhost`. Text input always remains available as a full fallback.
