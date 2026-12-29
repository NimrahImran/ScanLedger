// Prepares a file for the AI reader: images are resized (long side 2000 px) and re-encoded as JPEG,
// so phone photos of 5-10 MB become a few hundred KB; PDFs are sent as they are (up to 3 MB).

export const MAX_PDF = 3 * 1024 * 1024;
export const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

const readAsDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

function loadImage(src) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('This image could not be opened.')); img.src = src; });
}

export async function prepareFile(file) {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF) throw new Error('This PDF is larger than 3 MB. Export just the receipt page, or use a photo.');
    const url = await readAsDataURL(file);
    return { mime: 'application/pdf', data: url.split(',')[1], preview: null, bytes: file.size };
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use a JPG, PNG, WEBP or PDF file.');
  const src = URL.createObjectURL(file);
  try {
    const img = await loadImage(src);
    const scale = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale); const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    const url = c.toDataURL('image/jpeg', 0.88);
    return { mime: 'image/jpeg', data: url.split(',')[1], preview: url, bytes: Math.round(url.length * 0.75), width: w, height: h };
  } finally {
    URL.revokeObjectURL(src);
  }
}

export async function fetchAsFile(url, name) {
  const r = await fetch(url);
  const b = await r.blob();
  return new File([b], name, { type: b.type || 'image/jpeg' });
}
