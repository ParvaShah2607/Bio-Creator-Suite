import test from 'node:test';
import assert from 'node:assert/strict';
import { browserSession } from './browser-helper.mjs';

test('all guides are discoverable, responsive and lead to a localized creator', { timeout: 90000 }, async () => {
    const browser = await browserSession();
    try {
        const slugs = ['in-hindi', 'in-gujarati', 'in-marathi', 'for-boy', 'for-girl', 'word-format', 'pdf', 'samples'];
        const paths = slugs.map(slug => '/marriage-biodata-' + slug + '.html');
        const languages = ['hi', 'gu', 'mr', 'en'];
        const sitemap = await (await fetch(browser.origin + '/sitemap.xml')).text();
        const home = await (await fetch(browser.origin)).text();
        const titles = new Set(), descriptions = new Set();
        await browser.command('Network.enable');
        await browser.command('Network.setBlockedURLs', { urls: ['https://*'] });
        for (const [index, path] of paths.entries()) {
            const lang = languages[index] || 'en';
            const url = 'https://biodata-pro.in' + path;
            assert.equal(sitemap.split('<loc>' + url + '</loc>').length, 2);
            assert.ok(home.includes('href="' + path + '"'));
            const html = await (await fetch(browser.origin + path)).text();
            assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
            assert.ok(html.includes('<meta property="og:url" content="' + url + '">'));
            assert.ok(html.includes('<h1>') && html.includes('<dl>'));
            await browser.open(path);
            assert.equal(await browser.evaluate(`(async () => {
                const images = [...document.querySelectorAll('figure img')];
                await Promise.all(images.map(img => { img.loading = 'eager'; return img.decode(); }));
                return images.length;
            })()`), 3);
            await browser.evaluate(`document.querySelectorAll('details').forEach(node => node.open = true)`);
            for (const width of [320, 1440]) {
                await browser.command('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
                assert.ok(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), path + ' at ' + width);
            }
            const page = await browser.evaluate(`({
                title: document.title, description: document.querySelector('meta[name=description]').content,
                lang: document.documentElement.lang, headings: document.querySelectorAll('h1').length,
                links: Array.from(document.querySelectorAll('footer a'), a => a.pathname),
                actions: Array.from(document.querySelectorAll('.action'), a => a.getAttribute('href')),
                style: getComputedStyle(document.querySelector('.lead')).display
            })`);
            assert.ok(page.title && page.description);
            titles.add(page.title);
            descriptions.add(page.description);
            assert.equal(page.lang, lang);
            assert.equal(page.headings, 1);
            assert.equal(page.style, 'grid');
            assert.deepEqual(page.links, paths.filter(other => other !== path));
            assert.deepEqual(page.actions, Array(2).fill('/?lang=' + lang + '#create'));
            if (index < languages.length) {
                await browser.open(page.actions[0]);
                assert.equal(await browser.evaluate('document.querySelector("#languageSelect").value'), lang);
                assert.ok(await browser.evaluate('!!document.querySelector(location.hash + " #biodataForm")'));
            }
        }
        assert.equal(titles.size, paths.length);
        assert.equal(descriptions.size, paths.length);
    } finally { await browser.close(); }
});
