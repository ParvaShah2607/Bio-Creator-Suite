// Saves the biodata draft on this device only, so a refresh or app switch does not lose it.
import { store, FIELD_NAMES } from './state.js';
import { defaultPhoto } from './sample.js';

const KEY = 'biodataDraft';
let timer;
let discarded = false;

export function loadDraft() {
    try {
        const draft = JSON.parse(localStorage.getItem(KEY));
        return draft && typeof draft === 'object' ? draft : {};
    } catch {
        console.warn('Saved draft could not be read. No document content logged.');
        return {};
    }
}

function write(onError) {
    clearTimeout(timer);
    timer = undefined;
    if (discarded) return;
    const { values, hidden, photo, templateIndex } = store.state;
    const hasPhoto = photo !== defaultPhoto;
    const draft = { values, hidden, templateIndex, photo: hasPhoto ? photo : undefined };
    try {
        if (!hasPhoto && !hidden.length && !templateIndex && !Object.values(values).some(Boolean)) {
            localStorage.removeItem(KEY);
            return;
        }
        try {
            localStorage.setItem(KEY, JSON.stringify(draft));
        } catch {
            // Storage full: keep the typed details even if the photo does not fit.
            localStorage.setItem(KEY, JSON.stringify({ ...draft, photo: undefined }));
            onError();
        }
    } catch {
        onError();
    }
}

export function autosaveDraft(onError) {
    let previous = store.state;
    store.subscribe(state => {
        const changed = ['values', 'hidden', 'photo', 'templateIndex'].some(key => state[key] !== previous[key]);
        previous = state;
        if (!changed) return;
        clearTimeout(timer);
        timer = setTimeout(() => write(onError), 300);
    });
    const flush = () => { if (timer !== undefined) write(onError); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}

// Restores everything except the text fields, which script.js puts back into the inputs.
export function restoreChoices(draft) {
    if (Array.isArray(draft.hidden)) {
        for (const field of draft.hidden) {
            if (field === 'photo' || FIELD_NAMES.includes(field)) store.setIncluded(field, false);
        }
    }
    if (typeof draft.photo === 'string' && draft.photo.startsWith('data:image/')) store.setPhoto(draft.photo);
    try {
        store.selectTemplate(draft.templateIndex ?? 0);
    } catch {
        console.warn('Saved template is unavailable; using the first template.');
    }
}

export function discardDraft() {
    discarded = true;
    clearTimeout(timer);
    localStorage.removeItem(KEY);
}
