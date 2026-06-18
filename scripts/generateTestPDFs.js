import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

async function createTestPDFs() {
  console.log('Generating test PDF documents...');

  // 1. Create Document A (1 Page)
  const pdfDocA = await PDFDocument.create();
  const pageA = pdfDocA.addPage([600, 450]);
  const fontA = await pdfDocA.embedFont(StandardFonts.HelveticaBold);
  const fontRegularA = await pdfDocA.embedFont(StandardFonts.Helvetica);

  // Styling Title A
  pageA.drawText('Document A - Section 1', {
    x: 50,
    y: 350,
    size: 28,
    font: fontA,
    color: rgb(0.39, 0.4, 0.95), // Indigo
  });

  pageA.drawText('This is page 1 of Document A.', {
    x: 50,
    y: 300,
    size: 14,
    font: fontRegularA,
    color: rgb(0.1, 0.1, 0.1),
  });

  pageA.drawText('Verification Details:', { x: 50, y: 220, size: 14, font: fontA });
  pageA.drawText('• File Size: Small (~5 KB)', { x: 50, y: 190, size: 12, font: fontRegularA });
  pageA.drawText('• Page Count: 1 Page', { x: 50, y: 170, size: 12, font: fontRegularA });
  pageA.drawText('• Recommended Sorting Position: 1st (First)', { x: 50, y: 150, size: 12, font: fontRegularA });

  const pdfBytesA = await pdfDocA.save();
  const pathA = path.join(projectRoot, 'test-document-A.pdf');
  fs.writeFileSync(pathA, pdfBytesA);
  console.log(`Created: ${pathA}`);

  // 2. Create Document B (2 Pages)
  const pdfDocB = await PDFDocument.create();
  const fontB = await pdfDocB.embedFont(StandardFonts.HelveticaBold);
  const fontRegularB = await pdfDocB.embedFont(StandardFonts.Helvetica);

  // Document B - Page 1
  const pageB1 = pdfDocB.addPage([600, 450]);
  pageB1.drawText('Document B - Section 2', {
    x: 50,
    y: 350,
    size: 28,
    font: fontB,
    color: rgb(0.95, 0.25, 0.38), // Rose
  });

  pageB1.drawText('This is page 1 of Document B (which has 2 pages total).', {
    x: 50,
    y: 300,
    size: 14,
    font: fontRegularB,
  });

  // Document B - Page 2
  const pageB2 = pdfDocB.addPage([600, 450]);
  pageB2.drawText('Document B - Page 2 (Appendix)', {
    x: 50,
    y: 350,
    size: 24,
    font: fontB,
    color: rgb(0.95, 0.25, 0.38),
  });

  pageB2.drawText('This is the appendix page of Document B.', {
    x: 50,
    y: 300,
    size: 14,
    font: fontRegularB,
  });

  pageB2.drawText('If this document is merged behind Document A, this page should be the 3rd and final page of the combined file.', {
    x: 50,
    y: 200,
    size: 12,
    font: fontRegularB,
    color: rgb(0.4, 0.4, 0.4),
  });

  const pdfBytesB = await pdfDocB.save();
  const pathB = path.join(projectRoot, 'test-document-B.pdf');
  fs.writeFileSync(pathB, pdfBytesB);
  console.log(`Created: ${pathB}`);

  console.log('All test PDFs generated successfully in the project root folder!');
}

createTestPDFs().catch(console.error);
