/**
 * Cache-busting fingerprint for generated CSS/JS.
 *
 * GitHub Pages serves everything with `cache-control: max-age=600`, so after a
 * deploy the HTML is fresh while style.css and main.js can be up to ten minutes
 * old. A markup change plus a stale stylesheet renders broken — that is exactly
 * how the table of contents showed double numbering (`1. 1.`, `2. 2.1.`): the
 * new markup carries both native <ol> markers and the theme's toc-number spans,
 * and only the new CSS hides the markers.
 *
 * The fingerprint is an md5 over the theme's styl/js sources, so it changes only
 * when the CSS or JS actually changes, giving `style.css?v=abc12345`.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let cached;

hexo.extend.helper.register('asset_version', function () {
  if (cached) return cached;

  const files = [];
  const walk = dir => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(styl|css|js)$/.test(entry.name)) files.push(full);
    }
  };

  walk(path.join(hexo.theme_dir, 'source', 'css'));
  walk(path.join(hexo.theme_dir, 'source', 'js'));
  files.sort();

  const hash = crypto.createHash('md5');
  for (const file of files) {
    hash.update(path.relative(hexo.theme_dir, file));
    hash.update(fs.readFileSync(file));
  }

  cached = hash.digest('hex').slice(0, 8);
  return cached;
});
