/**
 * Make sitemap.xml byte-stable between builds.
 *
 * hexo-generator-sitemap sorts posts by `updated` — now that updated_option is
 * 'date', most entries tie — and emits tags in whatever order the tag collection
 * happens to iterate, which varies per build. The URL set is identical every
 * time, only the tag block order moved, so each deploy produced a spurious diff.
 *
 * Order is meaningless to crawlers, so sort the <url> blocks by <loc>. This
 * rewrites the route rather than the file: 'after_generate' runs before routes
 * are written to public/.
 */
const sortSitemap = xml => {
  const match = xml.match(/^([\s\S]*?<urlset[^>]*>)([\s\S]*)(<\/urlset>[\s\S]*)$/);
  if (!match) return xml;

  const [, head, body, tail] = match;
  const blocks = body.match(/<url>[\s\S]*?<\/url>/g) || [];
  if (blocks.length < 2) return xml;

  const locOf = block => (block.match(/<loc>([\s\S]*?)<\/loc>/) || [, ''])[1];
  blocks.sort((a, b) => locOf(a).localeCompare(locOf(b)));

  return `${head}\n${blocks.join('\n')}\n${tail}`;
};

hexo.extend.filter.register('after_generate', function () {
  const route = hexo.route.get('sitemap.xml');
  if (!route) return;

  const chunks = [];
  return new Promise(resolve => {
    route.on('data', chunk => chunks.push(chunk));
    route.on('error', resolve);
    route.on('end', () => {
      const xml = Buffer.concat(chunks).toString('utf8');
      const sorted = sortSitemap(xml);
      if (sorted !== xml) hexo.route.set('sitemap.xml', sorted);
      resolve();
    });
  });
});
