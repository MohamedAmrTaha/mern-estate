// Small wrapper around fetch so every page handles errors the same way.
// The API reports errors as { success: false, message }.
export async function apiFetch(url, { method, body, signal } = {}) {
  const options = { method: method || (body ? 'POST' : 'GET'), signal };
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  // A missing route or a stopped server answers with HTML or nothing, not JSON.
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null || data.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

export function validateImages(files) {
  if (files.some((file) => !file.type.startsWith('image/'))) {
    return 'Only image files are allowed';
  }
  if (files.some((file) => file.size > MAX_IMAGE_SIZE)) {
    return 'Each image must be smaller than 2 MB';
  }
  return null;
}

// Uses XMLHttpRequest because fetch cannot report upload progress.
export function uploadImages(files, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.responseType = 'json';
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const data = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300 && data?.urls) {
        resolve(data.urls);
      } else {
        reject(new Error(data?.message || `Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed: network error'));
    xhr.send(formData);
  });
}
