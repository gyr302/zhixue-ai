import './polyfills.js';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from './pdf-worker.js?worker&url';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function readPdfPages(file) {
  const assets = new URL(import.meta.env.BASE_URL + 'pdfjs/', window.location.origin).href;
  const task = getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: assets + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: assets + 'standard_fonts/',
    isEvalSupported: false,
  });
  task.onPassword = (updatePassword) => updatePassword(new Error('PasswordException（PDF 已加密，请上传解密后的文件）'));
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let page = 1; page <= pdf.numPages; page += 1) {
      const pdfPage = await pdf.getPage(page);
      const { items } = await pdfPage.getTextContent();
      let text = '';
      for (const item of items) {
        if (!('str' in item)) continue;
        if (text && !/\s$/u.test(text) && item.str && !(/\p{Script=Han}$/u.test(text) && /^\p{Script=Han}/u.test(item.str))) text += ' ';
        text += item.str + (item.hasEOL ? '\n' : '');
      }
      pages.push({ docName: file.name, page, content: text.trim() });
      pdfPage.cleanup();
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
