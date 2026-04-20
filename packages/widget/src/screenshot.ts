import html2canvas from 'html2canvas';

export async function captureScreenshot(): Promise<Blob | null> {
  try {
    const canvas = await html2canvas(document.body, {
      logging: false,
      useCORS: true,
      scale: 1,
    });
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 0.8);
    });
  } catch {
    return null;
  }
}

export async function uploadScreenshot(
  apiUrl: string,
  apiKey: string,
  blob: Blob,
): Promise<string | null> {
  const form = new FormData();
  form.append('file', blob, 'screenshot.png');

  const res = await fetch(`${apiUrl}/api/v1/feedback/screenshot`, {
    method: 'POST',
    headers: { 'x-api-key': apiKey },
    body: form,
  });

  if (!res.ok) return null;
  const { id } = await res.json();
  return id;
}
