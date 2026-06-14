/* ===== config.js ===== */
const SUPABASE_URL = "https://qshbhupwfucthzhntihc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_T1WUfLYblC1Ku6Jy9Lb8RQ_RFXJRwmS";

const BUCKET_NAME = "aseel-certificate-pdf-files";
const DOCUMENTS_TABLE = "aseel_certificate_documents";

const LOGIN_USER = "SickLeaveCertificate";
const LOGIN_USER_ALIAS = "Aseel";
const LOGIN_PASS = "12345";

const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";


/* ===== utils.js ===== */
function byId(id) {
  return document.getElementById(id);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text || "");
  return div.innerHTML;
}

function escapeJs(text) {
  return String(text || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, " ").replace(/\r/g, " ");
}

function createUuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (char) {
    const random = Math.random() * 16 | 0;
    const value = char === "x" ? random : (random & 0x3 | 0x8);
    return value.toString(16);
  });
}

function formatDate(dateValue) {
  try {
    return new Intl.DateTimeFormat("ar", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(dateValue));
  } catch (error) {
    return dateValue;
  }
}

function formatSize(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return size + " بايت";
  if (size < 1024 * 1024) return Math.round(size / 1024) + " كيلوبايت";
  return (size / (1024 * 1024)).toFixed(2) + " ميجابايت";
}

function safeFileName(name) {
  return String(name || "file.pdf").replace(/[^a-zA-Z0-9._-]/g, "-");
}

function getViewerUrl(fileId) {
  const currentPath = window.location.pathname;
  const basePath = currentPath.substring(0, currentPath.lastIndexOf("/") + 1);
  return window.location.origin + basePath + "viewer.html?id=" + encodeURIComponent(fileId);
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function blobOrFileToDataUrl(blob) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () { resolve(reader.result); };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function fetchBlobAsFile(url, fileName, mimeType) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("تعذر تحميل الملف من Supabase.");
  const blob = await response.blob();
  return new File([blob], fileName || "template.pdf", { type: mimeType || blob.type || "application/pdf" });
}

function setStatus(message, isError) {
  const status = byId("uploadStatus");
  if (!status) return;
  status.textContent = message || "";
  status.className = isError ? "error" : "status";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function hexToPdfRgb(hex) {
  const normalized = String(hex || "#000000").replace("#", "");
  const intValue = parseInt(normalized.length === 3 ? normalized.split("").map(c => c + c).join("") : normalized, 16);
  const r = ((intValue >> 16) & 255) / 255;
  const g = ((intValue >> 8) & 255) / 255;
  const b = (intValue & 255) / 255;
  return PDFLib.rgb(r, g, b);
}

function makeSickLeaveCertificateFileName() {
  const randomPart = Math.random().toString(36).slice(2, 10).toUpperCase();
  return "SickLeaveCertificate_" + randomPart + ".pdf";
}


/* ===== auth.js ===== */
function togglePasswordVisibility() {
  const passwordInput = byId("password");
  const toggleButton = byId("passwordToggle");
  const eyeOpen = byId("eyeOpen");
  const eyeClosed = byId("eyeClosed");
  if (!passwordInput || !toggleButton) return;

  const willShow = passwordInput.type === "password";
  passwordInput.type = willShow ? "text" : "password";

  const label = willShow ? "إخفاء كلمة المرور" : "إظهار كلمة المرور";
  toggleButton.setAttribute("aria-label", label);
  toggleButton.setAttribute("title", label);

  if (eyeOpen && eyeClosed) {
    eyeOpen.classList.toggle("hidden", willShow);
    eyeClosed.classList.toggle("hidden", !willShow);
  }
}

function login() {
  const username = byId("username").value.trim();
  const password = byId("password").value;
  const errorElement = byId("loginError");

  if ((username === LOGIN_USER || username === LOGIN_USER_ALIAS) && password === LOGIN_PASS) {
    errorElement.textContent = "";
    showApp();
    return;
  }

  errorElement.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة";
}

function logout() {
  byId("username").value = "";
  const passwordInput = byId("password");
  const toggleButton = byId("passwordToggle");
  const eyeOpen = byId("eyeOpen");
  const eyeClosed = byId("eyeClosed");

  if (passwordInput) {
    passwordInput.value = "";
    passwordInput.type = "password";
  }
  if (toggleButton) {
    toggleButton.setAttribute("aria-label", "إظهار كلمة المرور");
    toggleButton.setAttribute("title", "إظهار كلمة المرور");
  }
  if (eyeOpen && eyeClosed) {
    eyeOpen.classList.remove("hidden");
    eyeClosed.classList.add("hidden");
  }

  showLogin();
}

function showLogin() {
  byId("loginPage").classList.remove("hidden");
  byId("appPage").classList.add("hidden");
}

function showApp() {
  byId("loginPage").classList.add("hidden");
  byId("appPage").classList.remove("hidden");

  if (!supabaseClient) {
    byId("filesList").innerHTML = "<p class='error'>تنبيه: تأكد من رابط Supabase والمفتاح العام داخل assets/js/config.js.</p>";
    return;
  }

  loadFiles();
}


/* ===== pdf-editor.js ===== */
const editorState = {
  file: null,
  fileName: "",
  originalPdfBytes: null,
  pdfJsDocument: null,
  pageCount: 0,
  currentPage: 1,
  renderScale: 1.25,
  elements: [],
  selectedId: null,
  drag: null,
  qrDrag: null
};

async function openPdfEditor(file, sourceLabel) {
  if (!file || !String(file.name || "").toLowerCase().endsWith(".pdf")) {
    setStatus("الملف يجب أن يكون PDF.", true);
    return;
  }

  if (!window.pdfjsLib || !window.PDFLib || !window.QRCode) {
    setStatus("تعذر تحميل مكتبات PDF. تأكد من اتصال الإنترنت ثم افتح الصفحة مرة أخرى.", true);
    return;
  }

  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;

  setStatus("جاري فتح الملف داخل محرر PDF...");
  const arrayBuffer = await file.arrayBuffer();

  editorState.file = file;
  editorState.fileName = file.name || "SickLeaveCertificate.pdf";
  editorState.originalPdfBytes = new Uint8Array(arrayBuffer.slice(0));
  editorState.pdfJsDocument = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  editorState.pageCount = editorState.pdfJsDocument.numPages;
  editorState.currentPage = 1;
  editorState.elements = [];
  editorState.selectedId = null;

  byId("managerPanel").classList.add("hidden");
  byId("editorPanel").classList.remove("hidden");
  byId("editorFileName").textContent = (sourceLabel ? sourceLabel + ": " : "") + editorState.fileName;

  await renderCurrentPdfPage();
  setStatus("تم فتح الملف داخل المحرر. يمكنك إضافة نص أو صورة أو تغطية عنصر قديم.");
}

function closePdfEditor() {
  byId("editorPanel").classList.add("hidden");
  byId("managerPanel").classList.remove("hidden");
  editorState.selectedId = null;
}

async function renderCurrentPdfPage() {
  if (!editorState.pdfJsDocument) return;

  const page = await editorState.pdfJsDocument.getPage(editorState.currentPage);
  const viewport = page.getViewport({ scale: editorState.renderScale });
  const canvas = byId("pdfCanvas");
  const context = canvas.getContext("2d");

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.style.width = canvas.width + "px";
  canvas.style.height = canvas.height + "px";

  const wrap = byId("pdfPageWrap");
  const layer = byId("annotationLayer");
  wrap.style.width = canvas.width + "px";
  wrap.style.height = canvas.height + "px";
  layer.style.width = canvas.width + "px";
  layer.style.height = canvas.height + "px";

  await page.render({ canvasContext: context, viewport }).promise;
  byId("pageInfo").textContent = "صفحة " + editorState.currentPage + " من " + editorState.pageCount;
  renderAnnotationLayer();
}

async function goToPreviousPage() {
  if (editorState.currentPage <= 1) return;
  editorState.currentPage -= 1;
  editorState.selectedId = null;
  await renderCurrentPdfPage();
}

async function goToNextPage() {
  if (editorState.currentPage >= editorState.pageCount) return;
  editorState.currentPage += 1;
  editorState.selectedId = null;
  await renderCurrentPdfPage();
}

function addTextElement() {
  addEditorElement({
    type: "text",
    page: editorState.currentPage,
    x: 60,
    y: 60,
    width: 240,
    height: 55,
    text: "نص جديد",
    fontSize: Number(byId("fontSizeInput").value || 18),
    color: byId("fontColorInput").value || "#000000"
  });
}

function addCoverElement() {
  addEditorElement({
    type: "cover",
    page: editorState.currentPage,
    x: 60,
    y: 135,
    width: 220,
    height: 50,
    background: "#ffffff"
  });
}

function triggerImageElementPicker() {
  byId("imageInput").click();
}

async function addImageElementFromInput(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;

  if (!/^image\/(png|jpeg)$/.test(file.type)) {
    alert("اختر صورة PNG أو JPG.");
    return;
  }

  const dataUrl = await blobOrFileToDataUrl(file);
  addEditorElement({
    type: "image",
    page: editorState.currentPage,
    x: 80,
    y: 120,
    width: 180,
    height: 120,
    dataUrl: dataUrl
  });
}

function addEditorElement(element) {
  const layer = byId("annotationLayer");
  const id = createUuid();
  const width = Number(element.width || 120);
  const height = Number(element.height || 40);
  const maxX = Math.max(0, layer.clientWidth - width);
  const maxY = Math.max(0, layer.clientHeight - height);

  const nextElement = Object.assign({
    id,
    x: clamp(Number(element.x || 0), 0, maxX),
    y: clamp(Number(element.y || 0), 0, maxY),
    width,
    height
  }, element);

  editorState.elements.push(nextElement);
  editorState.selectedId = id;
  renderAnnotationLayer();
}

function renderAnnotationLayer() {
  const layer = byId("annotationLayer");
  layer.innerHTML = "";

  editorState.elements
    .filter(function (element) { return element.page === editorState.currentPage; })
    .forEach(function (element) {
      const node = document.createElement("div");
      node.className = "editor-element" + (element.id === editorState.selectedId ? " selected" : "");
      node.dataset.id = element.id;
      node.style.left = element.x + "px";
      node.style.top = element.y + "px";
      node.style.width = element.width + "px";
      node.style.height = element.height + "px";

      const moveHandle = document.createElement("div");
      moveHandle.className = "move-handle";
      moveHandle.textContent = "↕";
      node.appendChild(moveHandle);

      if (element.type === "text") {
        const content = document.createElement("div");
        content.className = "editor-text-content";
        content.contentEditable = "true";
        content.textContent = element.text || "";
        content.style.fontSize = Number(element.fontSize || 18) + "px";
        content.style.color = element.color || "#000000";
        content.addEventListener("input", function () {
          element.text = content.innerText;
        });
        content.addEventListener("focus", function () { selectEditorElement(element.id); });
        node.appendChild(content);
      }

      if (element.type === "image") {
        const img = document.createElement("img");
        img.className = "editor-image-content";
        img.src = element.dataUrl;
        node.appendChild(img);
      }

      if (element.type === "cover") {
        const cover = document.createElement("div");
        cover.className = "editor-cover-content";
        cover.style.background = element.background || "#ffffff";
        node.appendChild(cover);
      }

      const resizeHandle = document.createElement("div");
      resizeHandle.className = "resize-handle";
      node.appendChild(resizeHandle);

      node.addEventListener("pointerdown", function (event) {
        selectEditorElement(element.id);
        if (event.target.classList.contains("resize-handle")) {
          startResize(event, element.id);
          return;
        }
        if (event.target.classList.contains("move-handle") || element.type !== "text") {
          startDrag(event, element.id);
        }
      });

      layer.appendChild(node);
    });

  renderQrPreviewBox();
  updateSelectedElementControls();
}

function getCurrentPdfPageCanvasSize() {
  const layer = byId("annotationLayer");
  return { width: layer.clientWidth || 0, height: layer.clientHeight || 0 };
}

function getQrValuesForCanvas() {
  const size = getCurrentPdfPageCanvasSize();
  const scale = editorState.renderScale || 1;
  const qrPage = Number(byId("qrPage").value || 1);
  const qrSizePdf = Math.max(40, Number(byId("qrSize").value || 95));
  const qrXPdf = Math.max(0, Number(byId("qrX").value || 0));
  const qrYPdf = Math.max(0, Number(byId("qrY").value || 0));
  const cssSize = qrSizePdf * scale;
  const maxX = Math.max(0, size.width - cssSize);
  const maxY = Math.max(0, size.height - cssSize);
  const cssX = clamp(qrXPdf * scale, 0, maxX);
  const cssY = clamp(size.height - ((qrYPdf + qrSizePdf) * scale), 0, maxY);
  return { page: qrPage, x: cssX, y: cssY, size: cssSize };
}

function updateQrInputsFromCanvas(cssX, cssY, cssSize) {
  const size = getCurrentPdfPageCanvasSize();
  const scale = editorState.renderScale || 1;
  const pdfSize = Math.max(40, Math.round(cssSize / scale));
  const pdfX = Math.max(0, Math.round(cssX / scale));
  const pdfY = Math.max(0, Math.round((size.height - cssY - cssSize) / scale));
  byId("qrPage").value = editorState.currentPage;
  byId("qrSize").value = pdfSize;
  byId("qrX").value = pdfX;
  byId("qrY").value = pdfY;
}

function renderQrPreviewBox() {
  const layer = byId("annotationLayer");
  if (!layer || !editorState.pdfJsDocument) return;
  const qrPage = Number(byId("qrPage").value || 1);
  if (qrPage !== editorState.currentPage) return;

  const qr = getQrValuesForCanvas();
  const node = document.createElement("div");
  node.className = "qr-preview-element";
  node.id = "qrPreviewBox";
  node.style.left = qr.x + "px";
  node.style.top = qr.y + "px";
  node.style.width = qr.size + "px";
  node.style.height = qr.size + "px";
  node.title = "اسحب مربع QR لتحديث X و Y تلقائياً";

  const inner = document.createElement("div");
  inner.className = "qr-preview-inner";
  inner.textContent = "QR";
  node.appendChild(inner);

  const handle = document.createElement("div");
  handle.className = "qr-resize-handle";
  node.appendChild(handle);

  node.addEventListener("pointerdown", function(event) {
    if (event.target.classList.contains("qr-resize-handle")) {
      startQrResize(event);
    } else {
      startQrDrag(event);
    }
  });

  layer.appendChild(node);
}

function startQrDrag(event) {
  const node = byId("qrPreviewBox");
  if (!node) return;
  editorState.qrDrag = {
    mode: "drag",
    startX: event.clientX,
    startY: event.clientY,
    originalX: parseFloat(node.style.left) || 0,
    originalY: parseFloat(node.style.top) || 0,
    originalSize: node.offsetWidth,
    layerWidth: byId("annotationLayer").clientWidth,
    layerHeight: byId("annotationLayer").clientHeight
  };
  event.preventDefault();
  try { node.setPointerCapture(event.pointerId); } catch (e) {}
}

function startQrResize(event) {
  const node = byId("qrPreviewBox");
  if (!node) return;
  editorState.qrDrag = {
    mode: "resize",
    startX: event.clientX,
    startY: event.clientY,
    originalX: parseFloat(node.style.left) || 0,
    originalY: parseFloat(node.style.top) || 0,
    originalSize: node.offsetWidth,
    layerWidth: byId("annotationLayer").clientWidth,
    layerHeight: byId("annotationLayer").clientHeight
  };
  event.preventDefault();
  event.stopPropagation();
  try { node.setPointerCapture(event.pointerId); } catch (e) {}
}

function updateQrPreviewDuringDrag(event) {
  const drag = editorState.qrDrag;
  const node = byId("qrPreviewBox");
  if (!drag || !node) return;

  let nextX = drag.originalX;
  let nextY = drag.originalY;
  let nextSize = drag.originalSize;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;

  if (drag.mode === "drag") {
    nextX = clamp(drag.originalX + dx, 0, drag.layerWidth - drag.originalSize);
    nextY = clamp(drag.originalY + dy, 0, drag.layerHeight - drag.originalSize);
  }

  if (drag.mode === "resize") {
    nextSize = clamp(drag.originalSize + dx, 40 * (editorState.renderScale || 1), Math.min(drag.layerWidth - drag.originalX, drag.layerHeight - drag.originalY));
  }

  node.style.left = nextX + "px";
  node.style.top = nextY + "px";
  node.style.width = nextSize + "px";
  node.style.height = nextSize + "px";
  updateQrInputsFromCanvas(nextX, nextY, nextSize);
}

function moveQrToCurrentPage() {
  if (!editorState.pdfJsDocument) {
    setStatus("افتح ملف PDF أولاً حتى يظهر مربع QR داخل المحرر.", true);
    return;
  }
  byId("qrPage").value = editorState.currentPage;
  renderAnnotationLayer();
  setStatus("تم وضع QR في الصفحة الحالية. اسحب المربع الأخضر لتحديد المكان.");
}

function selectEditorElement(id) {
  editorState.selectedId = id;
  const layer = byId("annotationLayer");
  if (layer) {
    layer.querySelectorAll(".editor-element").forEach(function (node) {
      node.classList.toggle("selected", node.dataset.id === id);
    });
  }
  updateSelectedElementControls();
}

function getSelectedElement() {
  return editorState.elements.find(function (element) { return element.id === editorState.selectedId; });
}

function updateSelectedElementControls() {
  const selected = getSelectedElement();
  if (!selected || selected.type !== "text") return;
  byId("fontSizeInput").value = selected.fontSize || 18;
  byId("fontColorInput").value = selected.color || "#000000";
}

function updateSelectedTextStyle() {
  const selected = getSelectedElement();
  if (!selected || selected.type !== "text") return;
  selected.fontSize = Number(byId("fontSizeInput").value || selected.fontSize || 18);
  selected.color = byId("fontColorInput").value || selected.color || "#000000";
  renderAnnotationLayer();
}

function deleteSelectedElement() {
  if (!editorState.selectedId) return;
  editorState.elements = editorState.elements.filter(function (element) {
    return element.id !== editorState.selectedId;
  });
  editorState.selectedId = null;
  renderAnnotationLayer();
}

function startDrag(event, elementId) {
  const element = editorState.elements.find(function (item) { return item.id === elementId; });
  if (!element) return;
  const layer = byId("annotationLayer");
  editorState.drag = {
    mode: "drag",
    id: elementId,
    startX: event.clientX,
    startY: event.clientY,
    originalX: element.x,
    originalY: element.y,
    layerWidth: layer.clientWidth,
    layerHeight: layer.clientHeight
  };
  event.preventDefault();
}

function startResize(event, elementId) {
  const element = editorState.elements.find(function (item) { return item.id === elementId; });
  if (!element) return;
  const layer = byId("annotationLayer");
  editorState.drag = {
    mode: "resize",
    id: elementId,
    startX: event.clientX,
    startY: event.clientY,
    originalWidth: element.width,
    originalHeight: element.height,
    layerWidth: layer.clientWidth,
    layerHeight: layer.clientHeight
  };
  event.preventDefault();
}

window.addEventListener("pointermove", function (event) {
  if (editorState.qrDrag) {
    updateQrPreviewDuringDrag(event);
    return;
  }
  if (!editorState.drag) return;
  const element = editorState.elements.find(function (item) { return item.id === editorState.drag.id; });
  if (!element) return;

  const dx = event.clientX - editorState.drag.startX;
  const dy = event.clientY - editorState.drag.startY;

  if (editorState.drag.mode === "drag") {
    element.x = clamp(editorState.drag.originalX + dx, 0, editorState.drag.layerWidth - element.width);
    element.y = clamp(editorState.drag.originalY + dy, 0, editorState.drag.layerHeight - element.height);
  }

  if (editorState.drag.mode === "resize") {
    element.width = clamp(editorState.drag.originalWidth + dx, 24, editorState.drag.layerWidth - element.x);
    element.height = clamp(editorState.drag.originalHeight + dy, 18, editorState.drag.layerHeight - element.y);
  }

  const node = byId("annotationLayer").querySelector("[data-id='" + element.id + "']");
  if (node) {
    node.style.left = element.x + "px";
    node.style.top = element.y + "px";
    node.style.width = element.width + "px";
    node.style.height = element.height + "px";
  }
});

window.addEventListener("pointerup", function () {
  editorState.drag = null;
  editorState.qrDrag = null;
});

async function buildEditedPdfWithQr(fileId, statusElement) {
  const pdfDoc = await PDFLib.PDFDocument.load(editorState.originalPdfBytes.slice(0), { ignoreEncryption: false });
  const pages = pdfDoc.getPages();

  for (const element of editorState.elements) {
    const page = pages[element.page - 1];
    if (!page) continue;

    const pageHeight = page.getHeight();
    const x = element.x / editorState.renderScale;
    const y = pageHeight - ((element.y + element.height) / editorState.renderScale);
    const width = element.width / editorState.renderScale;
    const height = element.height / editorState.renderScale;

    if (element.type === "cover") {
      page.drawRectangle({ x, y, width, height, color: hexToPdfRgb(element.background || "#ffffff"), opacity: 1 });
    }

    if (element.type === "image" && element.dataUrl) {
      const imageBytes = dataUrlToUint8Array(element.dataUrl);
      const lower = element.dataUrl.slice(0, 40).toLowerCase();
      const embedded = lower.includes("image/jpeg") || lower.includes("image/jpg")
        ? await pdfDoc.embedJpg(imageBytes)
        : await pdfDoc.embedPng(imageBytes);
      page.drawImage(embedded, { x, y, width, height });
    }

    if (element.type === "text") {
      const textImageDataUrl = createTextImageDataUrl(element);
      const textImage = await pdfDoc.embedPng(dataUrlToUint8Array(textImageDataUrl));
      page.drawImage(textImage, { x, y, width, height });
    }
  }

  if (statusElement) statusElement.textContent = "جاري إنشاء QR وإضافته داخل PDF النهائي...";
  await drawQrOnPdf(pdfDoc, fileId);

  const newPdfBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false });
  return new Blob([newPdfBytes], { type: "application/pdf" });
}

function createTextImageDataUrl(element) {
  const ratio = 3;
  const width = Math.max(2, Math.round(element.width));
  const height = Math.max(2, Math.round(element.height));
  const canvas = document.createElement("canvas");
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = element.color || "#000000";
  ctx.font = Number(element.fontSize || 18) + "px Arial, Tahoma, sans-serif";

  const padding = 4;
  const lineHeight = Number(element.fontSize || 18) * 1.35;
  const lines = wrapTextForCanvas(ctx, element.text || "", width - padding * 2);
  let y = padding;
  for (const line of lines) {
    if (y + lineHeight > height) break;
    ctx.fillText(line, width - padding, y);
    y += lineHeight;
  }
  return canvas.toDataURL("image/png");
}

function wrapTextForCanvas(ctx, text, maxWidth) {
  const finalLines = [];
  const rawLines = String(text || "").replace(/\r/g, "").split("\n");
  rawLines.forEach(function (rawLine) {
    const words = rawLine.split(/\s+/).filter(Boolean);
    if (!words.length) {
      finalLines.push("");
      return;
    }
    let line = "";
    words.forEach(function (word) {
      const testLine = line ? line + " " + word : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        finalLines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    });
    finalLines.push(line);
  });
  return finalLines;
}

async function drawQrOnPdf(pdfDoc, fileId) {
  const pages = pdfDoc.getPages();
  if (!pages.length) throw new Error("ملف PDF لا يحتوي على صفحات.");

  const qrPage = Number(byId("qrPage").value || 1);
  const qrX = Number(byId("qrX").value || 410);
  const qrY = Number(byId("qrY").value || 70);
  const qrSize = Number(byId("qrSize").value || 95);
  const selectedPageIndex = Math.min(Math.max(qrPage, 1), pages.length) - 1;
  const page = pages[selectedPageIndex];
  const pageWidth = page.getWidth();
  const pageHeight = page.getHeight();
  const safeQrSize = Math.min(Math.max(qrSize, 40), pageWidth, pageHeight);
  const safeX = Math.min(Math.max(qrX, 0), pageWidth - safeQrSize);
  const safeY = Math.min(Math.max(qrY, 0), pageHeight - safeQrSize);
  const padding = Math.min(8, safeQrSize / 10);

  const qrDataUrl = await QRCode.toDataURL(getViewerUrl(fileId), {
    margin: 1,
    width: Math.max(300, safeQrSize * 4),
    errorCorrectionLevel: "H"
  });
  const qrImage = await pdfDoc.embedPng(dataUrlToUint8Array(qrDataUrl));

  page.drawRectangle({
    x: Math.max(0, safeX - padding),
    y: Math.max(0, safeY - padding),
    width: Math.min(pageWidth - Math.max(0, safeX - padding), safeQrSize + padding * 2),
    height: Math.min(pageHeight - Math.max(0, safeY - padding), safeQrSize + padding * 2),
    color: PDFLib.rgb(1, 1, 1),
    opacity: 1
  });
  page.drawImage(qrImage, { x: safeX, y: safeY, width: safeQrSize, height: safeQrSize });
}

async function saveFinalPdfWithQr() {
  if (!supabaseClient) {
    alert("لم يتم إعداد Supabase داخل config.js.");
    return;
  }
  if (!editorState.file || !editorState.originalPdfBytes) {
    alert("لا يوجد ملف مفتوح داخل المحرر.");
    return;
  }

  const saveButton = byId("saveFinalButton");
  saveButton.disabled = true;
  setStatus("جاري حفظ التعديلات وإضافة QR...");

  try {
    const fileId = createUuid();
    const safeName = safeFileName(editorState.fileName || "edited.pdf");
    const filePath = "final/" + fileId + "-QR-" + safeName;
    const publicUrlResult = supabaseClient.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    const finalPublicUrl = publicUrlResult.data.publicUrl;
    const qrPdfBlob = await buildEditedPdfWithQr(fileId, byId("uploadStatus"));

    setStatus("جاري رفع النسخة النهائية إلى Supabase...");
    const uploadResult = await supabaseClient.storage
      .from(BUCKET_NAME)
      .upload(filePath, qrPdfBlob, { contentType: "application/pdf", upsert: false });

    if (uploadResult.error) throw new Error(uploadResult.error.message);

    const insertResult = await supabaseClient
      .from(DOCUMENTS_TABLE)
      .insert({
        id: fileId,
        name: editorState.fileName,
        storage_path: filePath,
        public_url: finalPublicUrl,
        size_bytes: qrPdfBlob.size,
        visits: 0
      });

    if (insertResult.error) throw new Error(insertResult.error.message);

    setStatus("تم حفظ الملف النهائي مع QR بنجاح.");
    closePdfEditor();
    await loadFiles();
  } catch (error) {
    console.error(error);
    setStatus("حدث خطأ أثناء حفظ الملف النهائي: " + error.message, true);
  } finally {
    saveButton.disabled = false;
  }
}



/* ===== files.js ===== */
let allFiles = [];

async function loadFiles() {
  if (!supabaseClient) return;

  const filesList = byId("filesList");
  filesList.innerHTML = "<p class='small'>جاري تحميل الملفات...</p>";

  const result = await supabaseClient
    .from(DOCUMENTS_TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) {
    filesList.innerHTML = "<p class='error'>حدث خطأ أثناء تحميل الملفات: " + escapeHtml(result.error.message) + "</p>";
    return;
  }

  allFiles = result.data || [];
  renderFiles();
}

function renderFiles() {
  const filesList = byId("filesList");
  const searchInput = byId("searchInput");
  const searchValue = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const filteredFiles = allFiles.filter(function (file) {
    return String(file.name || "").toLowerCase().includes(searchValue);
  });

  byId("filesCount").textContent = allFiles.length;
  byId("visitsCount").textContent = allFiles.reduce(function (sum, file) {
    return sum + Number(file.visits || 0);
  }, 0);

  if (filteredFiles.length === 0) {
    filesList.innerHTML = "<p class='small'>لا توجد ملفات محفوظة حالياً.</p>";
    return;
  }

  filesList.innerHTML = "";
  filteredFiles.forEach(function (file) {
    const item = document.createElement("div");
    item.className = "file-item";
    item.innerHTML = `
      <h3>${escapeHtml(file.name)}</h3>
      <div class="file-meta">
        تاريخ الرفع: ${formatDate(file.created_at)}<br>
        حجم الملف: ${formatSize(file.size_bytes)}<br>
        عدد الزيارات: <strong>${file.visits || 0}</strong>
      </div>
      <div class="file-actions">
        <button class="secondary" type="button" data-action="view-file" data-id="${escapeHtml(file.id)}">عرض الملف</button>
        <button type="button" data-action="download-file" data-id="${escapeHtml(file.id)}">تحميل الملف</button>
        <button class="green" type="button" data-action="download-qr" data-id="${escapeHtml(file.id)}">تحميل الباركود</button>
        <button class="secondary" type="button" data-action="copy-link" data-id="${escapeHtml(file.id)}">نسخ رابط العرض</button>
        <button class="danger" type="button" data-action="delete-file" data-id="${escapeHtml(file.id)}">حذف</button>
      </div>
    `;
    filesList.appendChild(item);
  });
}

function getFileById(fileId) {
  return allFiles.find(function (file) { return file.id === fileId; });
}

function chooseLocalPdfFile() {
  byId("localPdfInput").click();
}

async function openLocalPdfInput(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  await openPdfEditor(file, "ملف من الجهاز");
}

async function downloadQrImage(fileId) {
  const viewerUrl = getViewerUrl(fileId);
  const file = getFileById(fileId);
  const fileName = file ? file.name : fileId;

  try {
    const qrDataUrl = await QRCode.toDataURL(viewerUrl, { margin: 1, width: 450, errorCorrectionLevel: "H" });
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = "QR-" + safeFileName(fileName || fileId).replace(/\.pdf$/i, "") + ".png";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    alert("تعذر إنشاء QR: " + error.message);
  }
}

async function copyViewerLink(fileId) {
  const viewerUrl = getViewerUrl(fileId);
  try {
    await navigator.clipboard.writeText(viewerUrl);
    alert("تم نسخ رابط العرض.");
  } catch (error) {
    prompt("انسخ رابط العرض:", viewerUrl);
  }
}

function viewFile(fileId) {
  window.open(getViewerUrl(fileId), "_blank", "noopener");
}

async function forceDownloadPdf(publicUrl, fileName) {
  const response = await fetch(publicUrl, { cache: "no-store" });
  if (!response.ok) throw new Error("تعذر تحميل الملف من الخادم.");

  const blob = await response.blob();
  const pdfBlob = blob.type === "application/pdf" ? blob : new Blob([blob], { type: "application/pdf" });
  const objectUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1000);
}

async function downloadOriginal(fileId) {
  const file = getFileById(fileId);
  if (!file) {
    alert("لم يتم العثور على الملف.");
    return;
  }

  try {
    await forceDownloadPdf(file.public_url, makeSickLeaveCertificateFileName());
  } catch (error) {
    console.error(error);
    alert("تعذر التحميل التلقائي. سيتم فتح الملف في نافذة جديدة.");
    window.open(file.public_url, "_blank", "noopener");
  }
}

async function deleteFile(fileId) {
  const file = getFileById(fileId);
  if (!file) {
    alert("لم يتم العثور على الملف.");
    return;
  }

  const confirmDelete = confirm("هل تريد حذف الملف: " + file.name + "؟");
  if (!confirmDelete) return;

  const storageResult = await supabaseClient.storage.from(BUCKET_NAME).remove([file.storage_path]);
  if (storageResult.error) {
    alert("تعذر حذف الملف من التخزين: " + storageResult.error.message);
    return;
  }

  const dbResult = await supabaseClient.from(DOCUMENTS_TABLE).delete().eq("id", file.id);
  if (dbResult.error) {
    alert("تم حذف الملف من التخزين لكن تعذر حذف السجل: " + dbResult.error.message);
    return;
  }

  allFiles = allFiles.filter(function (item) { return item.id !== file.id; });
  renderFiles();
}


/* ===== app.js ===== */
let supabaseClient = null;

window.addEventListener("DOMContentLoaded", function () {
  initializeSupabase();
  bindUiEvents();
  showLogin();
});

function initializeSupabase() {
  const urlReady = SUPABASE_URL && SUPABASE_URL.startsWith("https://") && SUPABASE_URL.endsWith(".supabase.co");
  const keyReady = SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.length > 20;

  if (urlReady && keyReady && window.supabase) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL.trim(), SUPABASE_ANON_KEY.trim());
  } else {
    supabaseClient = null;
  }
}

function bindUiEvents() {
  byId("loginButton").addEventListener("click", login);
  byId("logoutButton").addEventListener("click", logout);
  byId("passwordToggle").addEventListener("click", togglePasswordVisibility);

  [byId("username"), byId("password")].forEach(function (input) {
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") login();
    });
  });

  byId("choosePdfButton").addEventListener("click", chooseLocalPdfFile);
  byId("localPdfInput").addEventListener("change", openLocalPdfInput);

  byId("searchInput").addEventListener("input", renderFiles);
  byId("filesList").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;
    if (action === "view-file") viewFile(id);
    if (action === "download-file") downloadOriginal(id);
    if (action === "download-qr") downloadQrImage(id);
    if (action === "copy-link") copyViewerLink(id);
    if (action === "delete-file") deleteFile(id);
  });

  byId("closeEditorButton").addEventListener("click", closePdfEditor);
  byId("saveFinalButton").addEventListener("click", saveFinalPdfWithQr);
  byId("addTextButton").addEventListener("click", addTextElement);
  byId("addImageButton").addEventListener("click", triggerImageElementPicker);
  byId("imageInput").addEventListener("change", addImageElementFromInput);
  byId("addCoverButton").addEventListener("click", addCoverElement);
  byId("deleteElementButton").addEventListener("click", deleteSelectedElement);
  byId("fontSizeInput").addEventListener("change", updateSelectedTextStyle);
  byId("fontColorInput").addEventListener("change", updateSelectedTextStyle);
  byId("showQrOnCurrentPageButton").addEventListener("click", function(){ renderAnnotationLayer(); setStatus("تم تحديث مربع QR داخل المحرر."); });
  byId("moveQrToCurrentPageButton").addEventListener("click", moveQrToCurrentPage);
  ["qrPage","qrSize","qrX","qrY"].forEach(function(id){ byId(id).addEventListener("input", renderAnnotationLayer); });

  byId("prevPageButton").addEventListener("click", goToPreviousPage);
  byId("nextPageButton").addEventListener("click", goToNextPage);
}
