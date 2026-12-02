/**
* Thumbnail Helper
* @description Get the thumbnail url from a post
* @example
*     <%- thumbnail(post) %>
*/
hexo.extend.helper.register('thumbnail', function (post) {
    // og_image: a dedicated 1200x630 JPEG for social cards. Covers are WebP at
    // display width, which LinkedIn will not reliably accept (it documents only
    // JPG/PNG/GIF and requires at least 1200x627).
    return post.og_image || post.thumbnail || post.banner || post.cover || '';
});
