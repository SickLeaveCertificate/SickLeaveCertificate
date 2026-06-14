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
