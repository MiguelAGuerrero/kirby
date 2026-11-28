// jsdom ships no type declarations and @types/jsdom is not installed. ingest/lib/nasem-appj.ts only constructs a
// document from an HTML string (scripts are not run: no runScripts option), so this is all it needs.
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    readonly window: { readonly document: Document };
  }
}
