import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractThumbnailFromHtml,
  getDirectPlatformThumbnail,
  getThumbnailCandidates,
  classifyThumbnailFraming,
} from './thumbnailUtils';

test('extractThumbnailFromHtml extracts og:image in either attribute order and resolves relative URLs', () => {
  const html1 = `<html><head><meta property="og:image" content="/assets/hero.png" /></head></html>`;
  assert.equal(
    extractThumbnailFromHtml(html1, 'https://miruro.to/home'),
    'https://miruro.to/assets/hero.png'
  );

  const html2 = `<html><head><meta content="https://cdn.example.com/poster.jpg?w=800&amp;q=90" property="og:image:secure_url" /></head></html>`;
  assert.equal(
    extractThumbnailFromHtml(html2, 'https://example.com'),
    'https://cdn.example.com/poster.jpg?w=800&q=90'
  );
});

test('extractThumbnailFromHtml falls back to twitter:image and blocks unsafe schemes', () => {
  const unsafeHtml = `<meta property="og:image" content="javascript:alert(1)" /><meta name="twitter:image" content="https://img.site.com/card.webp" />`;
  assert.equal(
    extractThumbnailFromHtml(unsafeHtml, 'https://site.com'),
    'https://img.site.com/card.webp'
  );
});

test('getDirectPlatformThumbnail resolves YouTube and GitHub repository previews', () => {
  assert.equal(
    getDirectPlatformThumbnail('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
  assert.equal(
    getDirectPlatformThumbnail('https://youtu.be/dQw4w9WgXcQ'),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
  assert.equal(
    getDirectPlatformThumbnail('https://github.com/vercel/next.js'),
    'https://opengraph.githubassets.com/1/vercel/next.js'
  );
  assert.equal(getDirectPlatformThumbnail('https://github.com/explore'), '');
});

test('getThumbnailCandidates prioritizes stored image, resolved og:image, platform thumbnail, then screenshot fallback', () => {
  const candidates = getThumbnailCandidates(
    'https://github.com/facebook/react',
    'https://custom.cdn.com/react.png',
    'https://og.github.com/react.png'
  );
  assert.equal(candidates[0], 'https://custom.cdn.com/react.png');
  assert.equal(candidates[1], 'https://og.github.com/react.png');
  assert.equal(candidates[2], 'https://opengraph.githubassets.com/1/facebook/react');
  assert.ok(candidates[3].includes('image.thum.io/get/width/720/crop/450/noanimate/'));
});

test('classifyThumbnailFraming adapts layout to portrait, landscape, ultrawide, and rejects tiny favicons', () => {
  const tiny = classifyThumbnailFraming(32, 32);
  assert.equal(tiny.usable, false);
  assert.equal(tiny.layout, 'invalid');

  const portrait = classifyThumbnailFraming(600, 800);
  assert.equal(portrait.usable, true);
  assert.equal(portrait.layout, 'portrait-right');
  assert.ok(portrait.imgClass.includes('object-top'));

  const landscape = classifyThumbnailFraming(1200, 630);
  assert.equal(landscape.usable, true);
  assert.equal(landscape.layout, 'landscape-bleed');
  assert.ok(landscape.imgClass.includes('object-center'));

  const ultrawide = classifyThumbnailFraming(2400, 800);
  assert.equal(ultrawide.usable, true);
  assert.equal(ultrawide.layout, 'wide-bleed');
  assert.ok(ultrawide.imgClass.includes('object-right'));
});
