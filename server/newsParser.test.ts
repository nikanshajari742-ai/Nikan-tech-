import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRssFeedXml, stripHtmlTags } from './newsParser';

test('stripHtmlTags removes tags and decodes named and numeric entities', () => {
  assert.equal(stripHtmlTags('<p>Hello &amp; <b>World</b></p>'), 'Hello & World');
  assert.equal(stripHtmlTags('Nvidia&#8217;s new GPU &#8211; 2026'), 'Nvidia’s new GPU – 2026');
});

test('parseRssFeedXml parses RSS 2.0 items with media:content and pubDate', () => {
  const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
    <channel>
      <title>Test Tech Feed</title>
      <item>
        <title>Qualcomm Snapdragon 8 Elite Benchmark Leaks</title>
        <link>https://example.com/snapdragon-8</link>
        <pubDate>Thu, 26 Nov 2026 09:00:00 GMT</pubDate>
        <description><![CDATA[<p>Next-gen Qualcomm silicon brings faster NPU.</p>]]></description>
        <media:content url="https://cdn.example.com/chip.jpg" medium="image" />
      </item>
    </channel>
  </rss>`;

  const items = parseRssFeedXml(
    sampleRss,
    {
      name: 'TomHardware',
      url: 'https://example.com/feed',
      domain: 'example.com',
      category: 'processors',
      language: 'en',
    },
    new Date('2026-11-26T10:00:00Z').getTime(),
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].category, 'processors');
  assert.equal(items[0].source, 'TomHardware');
  assert.equal(items[0].imageUrl, 'https://cdn.example.com/chip.jpg');
  assert.equal(items[0].isBreaking, true);
  assert.equal(items[0].url, 'https://example.com/snapdragon-8');
});

test('parseRssFeedXml parses Atom entries cleanly', () => {
  const sampleAtom = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <title>OpenAI announces new reasoning architecture</title>
      <link rel="alternate" href="https://openai.com/news/reasoning" />
      <published>2026-11-26T08:00:00Z</published>
      <summary>Detailed overview of reasoning model advances.</summary>
    </entry>
  </feed>`;

  const items = parseRssFeedXml(
    sampleAtom,
    {
      name: 'The Verge',
      url: 'https://theverge.com/rss',
      domain: 'theverge.com',
      category: 'ai',
      language: 'en',
    },
    new Date('2026-11-26T10:00:00Z').getTime(),
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].category, 'ai');
  assert.equal(items[0].url, 'https://openai.com/news/reasoning');
});
