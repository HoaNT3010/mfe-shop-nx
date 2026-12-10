// A small Server-Side Includes processor for the subset of nginx's SSI syntax the
// demo uses, so the same template also works behind real nginx:
//   <!--# include virtual="/path" stub="name" -->   paste the response of /path here
//   <!--# block name="name" -->...<!--# endblock -->  fallback HTML for a failed include
//   <!--# if expr="$arg_x" -->...<!--# endif -->     keep the content only when ?x= is set
//   <!--# echo var="cookie_x" default="y" -->          print a cookie's value, HTML-escaped
//   $arg_x inside an include path                       the request's ?x= value, URL-encoded

const BLOCK = /<!--#\s*block\s+name="([\w-]+)"\s*-->([\s\S]*?)<!--#\s*endblock\s*-->/g;
const IF_ARG = /<!--#\s*if\s+expr="\$arg_(\w+)"\s*-->([\s\S]*?)<!--#\s*endif\s*-->/g;
const ECHO = /<!--#\s*echo\s+var="cookie_(\w+)"(?:\s+default="([^"]*)")?\s*-->/g;
const INCLUDE = /<!--#\s*include\s+virtual="([^"]+)"(?:\s+stub="([\w-]+)")?\s*-->/g;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const DEFAULT_FALLBACK = '<div class="ssi-fallback">This part of the page is unavailable right now.</div>';

/**
 * @param {string} template
 * @param {{ query: URLSearchParams, cookies?: Record<string, string>, fetchFragment: (path: string) => Promise<string> }} options
 *   fetchFragment resolves to the fragment's HTML, or rejects if it failed or timed out.
 * @returns {Promise<{ html: string, includes: { path: string, ok: boolean, ms: number, error?: string }[] }>}
 */
export async function processSsi(template, { query, cookies = {}, fetchFragment }) {
  const blocks = {};
  let html = template.replace(BLOCK, (_, name, body) => {
    blocks[name] = body;
    return '';
  });

  html = html.replace(IF_ARG, (_, arg, body) => (query.get(arg) ? body : ''));
  // Like nginx's echo (encoding="entity" is its default): a cookie is user input, so escape it.
  html = html.replace(ECHO, (_, name, fallback = '') => esc(Object.hasOwn(cookies, name) ? cookies[name] : fallback));

  // Fetch every include in parallel: the page takes as long as the slowest one (capped by the timeout).
  // URL state reaches the fragments: /fragments/store-hours?store=$arg_store. The value is
  // URL-encoded so it can't add params or change the path; the fragment validates it.
  html = html.replace(INCLUDE, (directive, path) =>
    directive.replace(path, path.replace(/\$arg_(\w+)/g, (_, arg) => encodeURIComponent(query.get(arg) ?? '')))
  );

  const found = [...html.matchAll(INCLUDE)];
  const includes = await Promise.all(
    found.map(async ([, path]) => {
      const started = performance.now();
      try {
        const body = await fetchFragment(path);
        return { path, ok: true, ms: Math.round(performance.now() - started), body };
      } catch (error) {
        return { path, ok: false, ms: Math.round(performance.now() - started), error: error.name === 'TimeoutError' ? 'timeout' : error.message };
      }
    })
  );

  let i = 0;
  html = html.replace(INCLUDE, (_, path, stub) => {
    const result = includes[i++];
    if (result.ok) return result.body;
    return stub !== undefined && stub in blocks ? blocks[stub] : DEFAULT_FALLBACK;
  });

  return { html, includes: includes.map(({ body, ...rest }) => rest) };
}
