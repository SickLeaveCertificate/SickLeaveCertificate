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
  drag: null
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

  updateSelectedElementControls();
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
