/**
 * Force heading ids to ASCII.
 *
 * hexo-renderer-marked slugs headings from the raw text, so a heading typed with
 * a typographic apostrophe gets an id containing U+2019:
 *
 *   <h1 id="The-Elephant’s-Digital-Cousin-How-LVMs-See-the-World">
 *
 * Hexo's toc() helper reads ids from the rendered HTML, so the TOC's href for a
 * non-ASCII id comes out percent-encoded:
 *
 *   href="#The-Elephant%E2%80%99s-Digital-Cousin-How-LVMs-See-the-World"
 *
 * Matching those two is spec behaviour (the fragment is percent-decoded before
 * the id comparison), but it depends on the browser doing it, and Safari has
 * long-standing bugs here. In practice the jump does nothing.
 *
 * So rewrite every heading id — and the .headerlink inside it — to an ASCII
 * slug at render time. toc() then reads ASCII ids and emits hrefs that match
 * byte for byte, with no decoding involved in any browser.
 */
const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&lt;': '<', '&gt;': '>' };

function slugify(str) {
  let s = str;
  for (const [entity, char] of Object.entries(ENTITIES)) s = s.split(entity).join(char);

  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')   // strip diacritics
    .replace(/['’‘`]/g, '')            // drop apostrophes rather than split the word
    .replace(/[^A-Za-z0-9]+/g, '-')    // everything else becomes a separator
    .replace(/^-+|-+$/g, '') || 'section';
}

hexo.extend.filter.register('after_post_render', function (data) {
  const used = new Map();

  data.content = data.content.replace(
    /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (whole, level, attrs, inner) => {
      const idMatch = attrs.match(/\bid="([^"]*)"/);
      if (!idMatch) return whole;

      const original = idMatch[1];
      const decoded = original.replace(/%([0-9A-Fa-f]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      );

      // duplicate headings must not share an id
      let id = slugify(decoded);
      const seen = used.get(id) || 0;
      used.set(id, seen + 1);
      if (seen) id = `${id}-${seen}`;

      const newAttrs = attrs.replace(/\bid="[^"]*"/, `id="${id}"`);

      // rewrite the .headerlink (and any other in-page link) in the heading
      let newInner = inner;
      for (const from of new Set([original, decoded])) {
        const re = new RegExp(`href="#${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g');
        newInner = newInner.replace(re, `href="#${id}"`);
      }

      return `<h${level}${newAttrs}>${newInner}</h${level}>`;
    }
  );

  return data;
});
