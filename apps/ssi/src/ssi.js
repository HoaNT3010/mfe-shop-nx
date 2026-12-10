// A small Server-Side Includes processor for the subset of nginx's SSI syntax the
// demo uses, so the same template also works behind real nginx:
//   <!--# include virtual="/path" stub="name" -->   paste the response of /path here
//   <!--# block name="name" -->...<!--# endblock -->  fallback HTML for a failed include
//   <!--# if expr="$arg_x" -->...<!--# endif -->     keep the content only when ?x= is set

const BLOCK = /<!--#\s*block\s+name="([\w-]+)"\s*-->([\s\S]*?)<!--#\s*endblock\s*-->/g;
const IF_ARG = /<!--#\s*if\s+expr="\$arg_(\w+)"\s*-->([\s\S]*?)<!--#\s*endif\s*-->/g;
const INCLUDE = /<!--#\s*include\s+virtual="([^"]+)"(?:\s+stub="([\w-]+)")?\s*-->/g;

const DEFAULT_FALLBACK = '<div class="ssi-fallback">This part of the page is unavailable right now.</div>';

/**
 * @param {string} template
 * @param {{ query: URLSearchParams, fetchFragment: (path: string) => Promise<string> }} options
 *   fetchFragment resolves to the fragment's HTML, or rejects if it failed or timed out.
 * @returns {Promise<{ html: string, includes: { path: string, ok: boolean, ms: number, error?: string }[] }>}
 */
export async function processSsi(template, { query, fetchFragment }) {
  const blocks = {};
  let html = template.replace(BLOCK, (_, name, body) => {
    blocks[name] = body;
    return '';
  });

  html = html.replace(IF_ARG, (_, arg, body) => (query.get(arg) ? body : ''));

  // Fetch every include in parallel: the page takes as long as the slowest one (capped by the timeout).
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
