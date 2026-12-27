import test from 'node:test';
import assert from 'node:assert/strict';
import { templates } from '../js/templates.js';
import { FIELD_NAMES } from '../js/state.js';

// Templates 9 abbreviates height/education to the first token by design.
const abbreviated = new Map([[9, ['height', 'education']]]);

test('every template renders all filled fields', () => {
    const sample = {};
    for (const field of FIELD_NAMES) sample[field] = `Synthetic ${field}`;
    sample.photo = 'data:image/svg+xml,<svg/>';

    for (let index = 0; index < templates.length; index++) {
        const html = templates[index].render(sample);
        for (const field of FIELD_NAMES) {
            const expected = abbreviated.get(index)?.includes(field)
                ? sample[field].split(' ')[0]
                : sample[field];
            assert.ok(html.includes(expected),
                `template ${index} missing field ${field}`);
        }
    }
});

test('empty data shows no name/occupation fallback placeholders', () => {
    const sample = {};
    for (const field of FIELD_NAMES) sample[field] = '';
    sample.photo = 'data:image/svg+xml,<svg/>';

    for (let index = 0; index < templates.length; index++) {
        const html = templates[index].render(sample);
        assert.ok(!html.includes("'s Name"), `template ${index} shows a name placeholder`);
        assert.ok(!html.includes('Your Name'), `template ${index} shows Your Name placeholder`);
        assert.ok(!html.includes('Occupation'), `template ${index} shows Occupation placeholder`);
    }
});
