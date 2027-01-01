import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { browserSession } from './browser-helper.mjs';

test('Pages excludes internal files without matching public scripts', async () => {
    const config = await readFile('_config.yml', 'utf8');
    const excluded = [...config.matchAll(/^  - (\S+)/gm)].map(match => match[1]);
    const matches = file => excluded.some(prefix => file.startsWith(prefix));
    for (const file of ['docs', 'server', 'client', 'shared', 'tests', 'features', 'README.md', 'plan.md', 'package.json', 'package-lock.json', 'worker', ...(await readdir('script')).map(name => 'script/' + name)]) {
        assert.ok(matches(file), file);
    }
    for (const file of ['script.js', 'js/vendor/html2canvas.min.js', 'index.html']) assert.ok(!matches(file), file);
    assert.doesNotMatch(await readFile('index.html', 'utf8'), /thousands/i);
});

test('mobile PDF sharing requires a tap, clears on edits and tracks only template and language', async () => {
    const browser = await browserSession();
    try {
        await browser.command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
        await browser.command('Page.addScriptToEvaluateOnNewDocument', { source: `
            window.shared = [];
            navigator.canShare = ({files}) => files[0].type === 'application/pdf';
            navigator.share = async ({files}) => shared.push(files[0].size);
        ` });
        await browser.open('/?lang=en');
        const result = await browser.evaluate(`(async () => {
            const events = [];
            window.gtag = (_, name, params) => events.push([name, params]);
            const input = document.getElementById('fullName');
            input.value = 'Synthetic Name';
            input.dispatchEvent(new Event('input', {bubbles:true}));
            document.querySelector('#reviewTemplates [data-template-idx="1"]').click();
            window.html2pdf = () => ({set(){return this},from(){return this},outputPdf(){return Promise.resolve(new Blob(['x'.repeat(500)]))}});
            HTMLAnchorElement.prototype.click = () => {};
            const button = document.querySelector('[data-export]');
            button.click();
            while (button.disabled) await new Promise(resolve => setTimeout(resolve, 50));
            const share = document.querySelector('[data-share-pdf]');
            if (shared.length || share.hidden) throw Error('Unexpected sharing state');
            share.click();
            input.value = 'Updated';
            input.dispatchEvent(new Event('input', {bubbles:true}));
            return {events, shared, hidden: share.hidden};
        })()`);
        assert.deepEqual(result, {shared:[500], hidden:true, events:['form_started','template_selected','download_clicked','download_requested'].map(name => [name, {template_index:name === 'form_started' ? 0 : 1, language:'en'}])});
    } finally { await browser.close(); }
});
