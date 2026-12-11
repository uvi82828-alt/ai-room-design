// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#f4f7f5;--surface:#ffffff;--text:#172522;--accent:#176b5b;--secondary:#425b53;--heading-font:Georgia,serif;--font:Arial,sans-serif}";
