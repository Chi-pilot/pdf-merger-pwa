import { PDFDocument } from 'pdf-lib';

/**
 * Reads a PDF file and retrieves its total page count.
 * Returns 0 if it fails (e.g., if the file is encrypted or invalid).
 */
export async function getPDFPageCount(file: File): Promise<number> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer, {
      updateMetadata: false,
      ignoreEncryption: true
    });
    return pdf.getPageCount();
  } catch (error) {
    console.error(`Failed to read page count for ${file.name}:`, error);
    return 0;
  }
}

/**
 * Merges an array of PDF files in the specified order.
 * Returns a Uint8Array representing the compiled merged PDF.
 */
export async function mergePDFs(files: File[]): Promise<Uint8Array> {
  if (files.length === 0) {
    throw new Error('No files provided for merging.');
  }

  // Create a new empty PDF Document
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      // Load the individual PDF
      const pdf = await PDFDocument.load(arrayBuffer);
      // Copy all pages from the source PDF
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      // Add each copied page to the new document
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    } catch (error) {
      console.error(`Error processing file: ${file.name}`, error);
      throw new Error(`Failed to process "${file.name}". It might be encrypted, password-protected, or corrupted.`);
    }
  }

  // Save the merged document as a binary array
  return await mergedPdf.save();
}

/**
 * Formats a file size in bytes to a human-readable string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
