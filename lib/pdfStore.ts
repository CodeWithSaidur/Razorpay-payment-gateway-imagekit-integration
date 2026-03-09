import fs from "fs";
import path from "path";
import crypto from "crypto";

export type PdfItem = {
  id: string;
  title: string;
  description?: string;
  price: number;
  fileName: string;
  originalName: string;
  imagekitFileId?: string;
  fileUrl?: string;
  createdAt: string;
};

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "pdfs.json");

function ensureDataFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify([]), "utf-8");
  }
}

function readAll(): PdfItem[] {
  ensureDataFile();
  const raw = fs.readFileSync(dataFile, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

function writeAll(items: PdfItem[]) {
  ensureDataFile();
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2), "utf-8");
}

export function getAllPdfs(): PdfItem[] {
  return readAll().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getPdfById(id: string): PdfItem | undefined {
  return readAll().find((item) => item.id === id);
}

export function createPdf(input: {
  title: string;
  description?: string;
  price?: number;
  fileName: string;
  originalName: string;
  imagekitFileId?: string;
  fileUrl?: string;
}): PdfItem {
  const items = readAll();
  const now = new Date().toISOString();
  const item: PdfItem = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description,
    price: input.price ?? 0,
    fileName: input.fileName,
    originalName: input.originalName,
    imagekitFileId: input.imagekitFileId,
    fileUrl: input.fileUrl,
    createdAt: now,
  };
  items.push(item);
  writeAll(items);
  return item;
}

export function updatePdf(
  id: string,
  updates: Partial<
    Pick<
      PdfItem,
      "title" | "description" | "price" | "fileName" | "originalName" | "imagekitFileId" | "fileUrl"
    >
  >
): PdfItem | undefined {
  const items = readAll();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return undefined;

  const updated: PdfItem = { ...items[index], ...updates };
  items[index] = updated;
  writeAll(items);
  return updated;
}

export function deletePdf(id: string): PdfItem | undefined {
  const items = readAll();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return undefined;
  const [removed] = items.splice(index, 1);
  writeAll(items);
  return removed;
}
