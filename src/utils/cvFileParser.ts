import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ALL_SKILLS } from '../lib/careerData';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImageAttachment {
  mimeType: string;
  data: string; // base64 without data URL prefix
}

export interface ParsedCVFile {
  kind: 'pdf-text' | 'pdf-scanned' | 'image';
  text: string;
  pageCount: number;
  attachments: ImageAttachment[];
}

export async function fileToImageAttachment(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({
        mimeType: file.type || 'image/png',
        data: base64,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

async function renderPdfPagesAsImages(pdf: pdfjsLib.PDFDocumentProxy, maxPages = 2): Promise<ImageAttachment[]> {
  const images: ImageAttachment[] = [];
  const count = Math.min(pdf.numPages, maxPages);

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    images.push({
      mimeType: 'image/jpeg',
      data: dataUrl.split(',')[1] || '',
    });
  }

  return images;
}

export async function parseCVFile(file: File): Promise<ParsedCVFile> {
  if (file.type.startsWith('image/')) {
    const attachment = await fileToImageAttachment(file);
    return {
      kind: 'image',
      text: '',
      pageCount: 1,
      attachments: [attachment],
    };
  }

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const maxPages = Math.min(pdf.numPages, 10);
    const pageTexts: string[] = [];

    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(strings.join(' ').replace(/\s+/g, ' ').trim());
    }

    const fullText = pageTexts.filter(Boolean).join('\n\n');
    if (fullText.replace(/\s+/g, '').length >= 40) {
      return {
        kind: 'pdf-text',
        text: fullText,
        pageCount: pdf.numPages,
        attachments: [],
      };
    }

    // Scanned image-only PDF fallback: render first 2 pages for Gemini Vision
    const attachments = await renderPdfPagesAsImages(pdf, 2);
    return {
      kind: 'pdf-scanned',
      text: '',
      pageCount: pdf.numPages,
      attachments,
    };
  }

  throw new Error('Please upload a PDF or image file (PNG, JPG, WEBP).');
}

/**
 * Lightweight client-side RAG chunking & retrieval:
 * Splits CV text into chunks and ranks them against CareerLens skill taxonomy
 * and CV section keywords so Gemini receives the highest-signal grounded context.
 */
export function retrieveRelevantCVChunks(fullText: string, maxChunks = 6): {
  chunks: string[];
  totalChunks: number;
} {
  const rawParagraphs = fullText
    .split(/\n{2,}|(?=\b(?:skills|technical skills|projects|experience|internship|education|certifications|tools)\b)/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 15);

  // Split overly long paragraphs into ~550-char chunks
  const allChunks: string[] = [];
  for (const para of rawParagraphs) {
    if (para.length <= 600) {
      allChunks.push(para);
    } else {
      for (let i = 0; i < para.length; i += 500) {
        allChunks.push(para.slice(i, i + 580).trim());
      }
    }
  }

  if (allChunks.length === 0 && fullText.trim()) {
    allChunks.push(fullText.trim().slice(0, 2000));
  }

  const skillKeywords = ALL_SKILLS.map((s) => s.name.toLowerCase().split(/[&/]/)[0].trim());
  const sectionKeywords = ['project', 'skill', 'experience', 'built', 'developed', 'implemented', 'framework', 'database', 'api', 'git', 'testing'];

  const scored = allChunks.map((chunk, idx) => {
    const lower = chunk.toLowerCase();
    let score = 0;
    for (const kw of skillKeywords) {
      if (kw.length >= 2 && lower.includes(kw)) score += 2;
    }
    for (const sk of sectionKeywords) {
      if (lower.includes(sk)) score += 1;
    }
    return { chunk, idx, score };
  });

  const top = scored
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, maxChunks)
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.chunk);

  return { chunks: top, totalChunks: allChunks.length };
}
