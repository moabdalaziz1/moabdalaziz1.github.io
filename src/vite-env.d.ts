/// <reference types="vite/client" />

// Vite's client types only declare lowercase extensions; project screenshots use .PNG.
declare module '*.PNG' {
  const src: string;
  export default src;
}
