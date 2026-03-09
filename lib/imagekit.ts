const IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";
const IMAGEKIT_API_BASE_URL = "https://api.imagekit.io/v1/files";

function getImageKitPrivateKey() {
  const privateKey =
    process.env.IMAGEKIT_PRIVATE_KEY ?? process.env.Imagekit_Privatekey;

  if (!privateKey || privateKey.trim().length === 0) {
    throw new Error("ImageKit private key is not configured");
  }

  return privateKey.trim();
}

function toAuthHeader(privateKey: string) {
  const token = Buffer.from(`${privateKey}:`).toString("base64");
  return `Basic ${token}`;
}

export async function uploadPdfToImageKit(input: {
  file: File;
  fileName: string;
  folder?: string;
}) {
  const privateKey = getImageKitPrivateKey();
  const form = new FormData();
  form.append("file", input.file);
  form.append("fileName", input.fileName);
  form.append("useUniqueFileName", "true");
  if (input.folder) {
    form.append("folder", input.folder);
  }

  const res = await fetch(IMAGEKIT_UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: toAuthHeader(privateKey),
    },
    body: form,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ImageKit upload failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as { fileId?: string; url?: string; name?: string };
  if (!data.fileId || !data.url || !data.name) {
    throw new Error("ImageKit upload response was missing file metadata");
  }

  return {
    fileId: data.fileId,
    url: data.url,
    fileName: data.name,
  };
}

export async function deleteFromImageKit(fileId: string) {
  const privateKey = getImageKitPrivateKey();

  const res = await fetch(`${IMAGEKIT_API_BASE_URL}/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
    headers: {
      Authorization: toAuthHeader(privateKey),
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ImageKit delete failed (${res.status}): ${body}`);
  }
}
