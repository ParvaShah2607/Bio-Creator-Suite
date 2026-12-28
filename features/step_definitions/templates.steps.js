import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { templates } from '../../js/templates.js';
import { FIELD_NAMES } from '../../js/state.js';

// Template 10 shortens height and education to the first word by design.
const abbreviated = { 10: ['height', 'education'] };

Given('every field has been filled in', function () {
    this.data = Object.fromEntries(FIELD_NAMES.map(field => [field, `Synthetic ${field}`]));
    this.data.photo = 'data:image/svg+xml,<svg/>';
});

Then('template {int} shows every field', function (template) {
    const html = templates[template - 1].render(this.data);
    const missing = FIELD_NAMES.filter(field => {
        const value = this.data[field];
        return !html.includes(abbreviated[template]?.includes(field) ? value.split(' ')[0] : value);
    });
    assert.deepEqual(missing, []);
});
