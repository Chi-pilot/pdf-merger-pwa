# PDF Synergy - Standalone PDF Merger PWA

PDF Synergy is a premium, lightweight, standalone Progressive Web App (PWA) designed to merge two or more PDF documents. It runs **100% client-side** inside the browser sandboxing environment—meaning no PDF files are ever uploaded to any server, offering absolute privacy and security.

It works fully **offline** once loaded and is fully installable on **Windows** and **Chromebook (ChromeOS)** desktops, where it gets its own launch icon and runs in a native, borderless window.

---

## Key Features

- 🔒 **100% Private & Secure**: Zero server uploads. All PDF parsing and stitching happens locally in the browser memory using `pdf-lib`.
- ✈️ **Offline First**: Service worker caching guarantees that the application runs anywhere, anytime, without an internet connection.
- 📂 **Multi-Directory Access**: Uses the modern Chromium **File System Access API** (`showOpenFilePicker` and `showSaveFilePicker`) allowing you to choose files from different folders one-by-one and prompt where to save the result.
- ↕️ **File Prioritization**: Queue selected documents and visually reorder them (Move Up / Down) to specify the merging sequence.
- 🖥️ **Chromebook & Windows Desktop Standalone**: Installs directly from the browser to your desktop or Chromebook launcher.

---

## Installation & Setup

To get the application up and running locally:

### 1. Install Dependencies
You need Node.js and `pnpm` installed. Run this command in the project folder:
```bash
pnpm install
```

### 2. Start the Development Server
Run the local Vite dev server:
```bash
pnpm dev
```
By default, the application will open at: **`http://localhost:5173`**

---

## How to Install as a Desktop Standalone App

Once the app is running in your web browser (Chrome or Microsoft Edge):

### On Chromebook (ChromeOS)
1. Navigate to the local URL: `http://localhost:5173`.
2. Look at the bottom of the page and click the glowing button **"Install to Desktop / Chromebook"**.
3. Alternatively, click the **Install Icon** (a computer screen with a down arrow) on the right side of the browser address bar.
4. Click **Install** in the popup confirmation.
5. The app will immediately launch in its own standalone window and add a shortcut icon to your shelf and app launcher.

### On Windows (x64)
1. Navigate to the local URL: `http://localhost:5173`.
2. Click the glowing button **"Install to Desktop / Chromebook"** in the footer.
3. Confirm the installation.
4. An icon named **"PDF Synergy"** will be added to your Windows Desktop and Start Menu.
5. Double-clicking the icon will launch the program in a native-looking window (independent of the web browser shell).

---

## Testing Guide (Using Programmatic Test Files)

To verify that the merging logic, page counts, and reordering work correctly, we have provided an automated test document generator.

### Step 1: Generate the Test PDF Files
Run the test generator command:
```bash
pnpm generate-tests
```
This script will create two distinct, labeled PDF files in your project directory:
- 📄 **`test-document-A.pdf`**: A 1-page PDF colored in Indigo, with page title "Document A - Section 1".
- 📄 **`test-document-B.pdf`**: A 2-page PDF colored in Rose, with pages "Document B - Section 2" and "Document B - Page 2 (Appendix)".

### Step 2: Perform the Test Run
1. Open **PDF Synergy** in its standalone window.
2. Click the drop zone to open the file selector, or drag and drop both `test-document-A.pdf` and `test-document-B.pdf` into the app.
3. Observe the list:
   - **`test-document-A.pdf`** should list `1 page`.
   - **`test-document-B.pdf`** should list `2 pages`.
4. Test the prioritization:
   - Click the **▼** or **▲** buttons on the files to swap their order.
   - Position **`test-document-A.pdf`** first, and **`test-document-B.pdf`** second.
5. Click **Merge & Save PDFs**:
   - A window will pop open asking where you want to save the result.
   - Select a destination folder and input a name (e.g., `merged-test-result.pdf`), then click Save.
6. Verify the Result:
   - Open the newly saved `merged-test-result.pdf`.
   - It should contain exactly **3 pages**.
   - Page 1 should be **Document A** (Indigo).
   - Page 2 should be **Document B - Page 1** (Rose).
   - Page 3 should be **Document B - Page 2** (Rose).
7. Re-run the test but swap the order (B first, A second) to ensure the prioritization order changes the page stitching sequence correctly!
