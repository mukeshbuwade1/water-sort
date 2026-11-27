/**
 * `app.config.ts` runs in Node and checks for `google-services.json` with `existsSync`. The app has
 * no `@types/node`, which would also put Node globals into the app's type space, so this declares
 * only the one function the config uses, for `tsc` and ESLint.
 */
declare module 'node:fs' {
  export function existsSync(path: string): boolean;
}
