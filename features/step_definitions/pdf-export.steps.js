import assert from 'node:assert/strict';
import { Given, When, Then } from '@cucumber/cucumber';
import { browserSession } from '../../tests/browser-helper.mjs';

Given('I open the site on a phone', async function () {
    this.browser = await browserSession();
    await this.browser.open();
    await this.browser.command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
});

Given('I have filled in a complete biodata', async function () {
    await this.browser.evaluate(`(async () => {
        const { store } = await import('/js/state.js');
        const { sampleData } = await import('/js/sample.js');
        for (const [key, value] of Object.entries(sampleData)) if (key !== 'photo') store.setField(key, value);
        store.setField('contactNumber', '1234567890');
        store.setField('email', 'synthetic@example.invalid');
        const createUrl = URL.createObjectURL.bind(URL);
        URL.createObjectURL = blob => { if (blob.type === 'application/pdf') window.pdf = blob; return createUrl(blob); };
        HTMLAnchorElement.prototype.click = () => {};
    })()`);
});

When('I download the PDF using template {int}', async function (template) {
    this.pdf = await this.browser.evaluate(`(async () => {
        const { store } = await import('/js/state.js');
        const { handleDownload } = await import('/js/export.js');
        store.selectTemplate(${template - 1});
        // The first download loads the PDF engine; the second one is measured.
        await handleDownload();
        const engine = window.html2pdf;
        let contentHeight;
        window.html2pdf = () => ({
            set(options) {
                options.html2canvas.onclone = doc => {
                    const container = doc.querySelector('.html2pdf__container');
                    contentHeight = container.querySelector('.template-document').getBoundingClientRect().bottom - container.getBoundingClientRect().top;
                };
                return engine().set(options);
            }
        });
        window.pdf = null;
        const status = await handleDownload();
        const bytes = new Uint8Array(await window.pdf.arrayBuffer());
        const inkPerPage = [];
        let start = -1, pdfHeight = 0;
        for (let i = 0; i < bytes.length - 2; i++) {
            if (start < 0 && bytes[i] === 255 && bytes[i + 1] === 216 && bytes[i + 2] === 255) start = i;
            else if (start >= 0 && bytes[i] === 255 && bytes[i + 1] === 217) {
                const image = await createImageBitmap(new Blob([bytes.slice(start, i + 2)], { type: 'image/jpeg' }));
                const context = new OffscreenCanvas(100, 140).getContext('2d');
                context.drawImage(image, 0, 0, 100, 140);
                const data = context.getImageData(0, 0, 100, 140).data;
                let dark = 0;
                for (let p = 0; p < data.length; p += 4) if (data[p] < 240 || data[p + 1] < 240 || data[p + 2] < 240) dark++;
                inkPerPage.push(dark);
                pdfHeight += image.height * 794 / image.width;
                start = -1;
            }
        }
        return { status, inkPerPage, pdfHeight, contentHeight };
    })()`);
});

Then('every page of the PDF has visible content', function () {
    const { status, inkPerPage } = this.pdf;
    assert.equal(status, 'download-requested');
    assert.ok(inkPerPage.length && inkPerPage.every(count => count > 100), `blank page: ${JSON.stringify(inkPerPage)}`);
});

Then('nothing is cut off at the bottom', function () {
    const { pdfHeight, contentHeight } = this.pdf;
    assert.ok(pdfHeight >= contentHeight - 2, `PDF is ${pdfHeight}px tall, content is ${contentHeight}px`);
});
