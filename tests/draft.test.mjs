import test from 'node:test';
import assert from 'node:assert/strict';
import { browserSession } from './browser-helper.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

test('draft survives a reload, photos are shrunk, and Clear my data removes everything', { timeout: 120000 }, async () => {
    const browser = await browserSession();
    const reload = async () => { await browser.open('/privacy.html'); await browser.open(); };
    try {
        await browser.open();
        const photo = await browser.evaluate(`(async () => {
            const { store } = await import('/js/state.js');
            const { selectPhoto } = await import('/js/photo.js');
            for (const [id, value] of [['fullName', 'Saved Name'], ['religion', 'Hindu'], ['aboutFamily', 'परिवार']]) {
                const input = document.getElementById(id);
                input.value = value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }
            const canvas = document.createElement('canvas');
            canvas.width = 3000; canvas.height = 2000;
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            await selectPhoto(new File([blob], 'photo.png', { type: 'image/png' }));
            store.setIncluded('email', false);
            store.selectTemplate(3);
            const image = new Image();
            image.src = store.state.photo;
            await image.decode();
            return { width: image.naturalWidth, height: image.naturalHeight, type: store.state.photo.slice(0, 23) };
        })()`);
        assert.deepEqual(photo, { width: 800, height: 533, type: 'data:image/jpeg;base64,' });

        // Leaving immediately, before the save delay elapses, must still keep the draft.
        await reload();
        const read = `(async () => {
            const { store } = await import('/js/state.js');
            const { values, hidden, templateIndex, photo } = store.state;
            return { name: values.fullName, input: document.getElementById('fullName').value, religion: values.religion,
                about: values.aboutFamily, hidden, templateIndex, hasPhoto: photo.startsWith('data:image/jpeg') };
        })()`;
        assert.deepEqual(await browser.evaluate(read), { name: 'Saved Name', input: 'Saved Name', religion: 'Hindu', about: 'परिवार', hidden: ['email'], templateIndex: 3, hasPhoto: true });

        await browser.evaluate(`window.confirm = () => false; document.getElementById('clearData').click()`);
        assert.ok(await browser.evaluate(`localStorage.getItem('biodataDraft')`), 'Cancelling keeps the draft');
        await browser.evaluate(`window.confirm = () => true; window.beforeReload = true; document.getElementById('clearData').click()`);
        for (let attempt = 0; attempt < 100 && await browser.evaluate(`window.beforeReload === true || document.readyState !== 'complete'`); attempt++) await pause(100);
        await pause(500);
        assert.equal(await browser.evaluate(`localStorage.getItem('biodataDraft')`), null);
        assert.deepEqual(await browser.evaluate(read), { name: '', input: '', religion: '', about: '', hidden: [], templateIndex: 0, hasPhoto: false });

        await browser.evaluate(`localStorage.setItem('biodataDraft', '{"values":{"fullName":5},"hidden":["nope"],"templateIndex":99,"photo":"http://x"}')`);
        await reload();
        assert.deepEqual(await browser.evaluate(read), { name: '', input: '', religion: '', about: '', hidden: [], templateIndex: 0, hasPhoto: false });
        assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), []);
    } finally { await browser.close(); }
});
