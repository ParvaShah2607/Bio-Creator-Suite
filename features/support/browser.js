import { After, setDefaultTimeout } from '@cucumber/cucumber';

setDefaultTimeout(60000);

After(async function () {
    await this.browser?.close();
});
