// Type declarations so TypeScript accepts GLSL file imports as strings
declare module '*.frag' { const src: string; export default src; }
declare module '*.vert' { const src: string; export default src; }
declare module '*.glsl' { const src: string; export default src; }
