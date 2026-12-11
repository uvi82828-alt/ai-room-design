// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#172321;--surface:#25312e;--text:#f1f3ef;--accent:#51c3a7;--secondary:#d0c9b7;--on-accent:#10211d;--line:#485751;--radius:12px;--focus:#f4c96a;--font-heading:Inter,Arial,sans-serif;--font-body:'Public Sans',Arial,sans-serif}html{color-scheme:dark}body{background:var(--background);color:var(--text);font-family:var(--font-body);line-height:1.55}a{color:#b5e5d8}button,input,select,textarea{font:inherit}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid var(--focus);outline-offset:3px}button:hover{filter:brightness(1.12)}button:active{filter:brightness(.88)}button:disabled{opacity:.58;cursor:not-allowed}::selection{background:var(--accent);color:var(--on-accent)}";
