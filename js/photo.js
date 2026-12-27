import { store } from './state.js';
import { t } from './localization.js';

let revision = 0;
const MAX_PHOTO_SIDE = 800;

// Camera photos are several MB; a smaller copy keeps typing fast and fits in the saved draft.
function shrink(image) {
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
}
export function removePhoto() {
    revision++;
    store.removePhoto();
    document.getElementById('photoInput').value = '';
}

export async function selectPhoto(file) {
    if (!file) return;
    const request = ++revision;
    try {
        const photo = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('PHOTO_READ'));
            reader.readAsDataURL(file);
        });
        if (typeof photo !== 'string' || !photo.startsWith('data:image/')) throw new Error('PHOTO_TYPE');
        const image = new Image();
        image.src = photo;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new Error('PHOTO_DECODE');
        if (request === revision) {
            store.setPhoto(shrink(image));
            document.getElementById('photoError').textContent = '';
        }
    } catch {
        if (request === revision) {
            console.warn('Photo selection failed (read/type/decode). No image data logged.');
            document.getElementById('photoError').textContent = t('photoError');
        }
    } finally {
        if (request === revision) document.getElementById('photoInput').value = '';
    }
}
