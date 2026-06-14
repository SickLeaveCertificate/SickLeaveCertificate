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
