# First Crack

A living library of Indonesian coffee beans.
Experimental web exploration — WebGL + Three.js + React.

---

## Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Run dev server
npm run dev

# 3. Open in browser
# → http://localhost:3000
```

You should see:
- Dark warm background
- Crema texture filling the entire hero viewport
- Nav (First Crack / Library / About)
- Headline: "Beans, slowly collected. From the archipelago."
- Field-note at bottom-left, "Scroll" at bottom-right

---

## Project structure

```
first-crack/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Home page (just renders <Hero />)
│   └── globals.css         # Dark warm foundation styles
├── components/
│   └── Hero/
│       ├── Hero.tsx        # Hero section wrapper (canvas + HTML overlay)
│       └── CremaScene.tsx  # Three.js scene — fullscreen quad
├── lib/
│   └── shaders/
│       ├── base.vert       # Pass-through vertex shader
│       └── display.frag    # Display fragment shader (sample texture)
├── public/
│   └── textures/
│       └── crema.jpg       # Your AI-generated crema texture
└── package.json
```

---

## Tech stack

- **Next.js 14** — App Router
- **React Three Fiber** — Three.js for React
- **@react-three/drei** — useful R3F helpers
- **GSAP** — timeline animation
- **Lenis** — smooth scroll
- **TypeScript**
- **Custom GLSL** — `.vert` / `.frag` files imported as raw strings via webpack rule

---

## Notes

- Texture wrapping is set to `ClampToEdgeWrapping` to prevent visible seams when distortion is added later.
- Mipmaps are disabled — we want crisp pixels for shader manipulation.
- DPR capped at 2 for performance on retina displays.
- Antialias is **off** on the renderer because fluid simulation does its own resolution-managed smoothing.
