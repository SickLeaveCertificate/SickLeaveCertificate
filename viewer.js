const viewerSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let currentFileUrl = "";
let currentFileName = "SickLeaveCertificate.pdf";

document.addEventListener("DOMContentLoaded", loadFileFromUrl);

async function loadFileFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const fileId = params.get("id");
  const openButton = document.getElementById("openButton");
  const fileUrlLine = document.getElementById("fileUrlLine");

  if (!fileId) {
    showError("رابط غير صحيح. لا يوجد رقم ملف.");
    return;
  }

  const result = await viewerSupabaseClient
    .from(DOCUMENTS_TABLE)
    .select("id, name, public_url, visits")
    .eq("id", fileId)
    .single();

  if (result.error || !result.data) {
    showError("تعذر العثور على الملف.");
    return;
  }

  const file = result.data;
  currentFileName = file.name || "SickLeaveCertificate.pdf";
  document.title = currentFileName;
  fileUrlLine.textContent = shortenUrlForPreview(file.public_url);
  currentFileUrl = file.public_url;
  openButton.textContent = "فتح";
  openButton.disabled = false;
  openButton.addEventListener("click", function () { openPdfDirectly(currentFileUrl); });
  increaseVisits(file);
}

function openPdfDirectly(publicUrl) {
  if (!publicUrl) {
    showError("رابط الملف غير متوفر.");
    return;
  }
  window.location.href = publicUrl;
}

function shortenUrlForPreview(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname || "";
    return parsed.origin + path.slice(0, 18) + "...";
  } catch (error) {
    return String(url || "").slice(0, 40) + "...";
  }
}

async function increaseVisits(file) {
  const nextVisits = Number(file.visits || 0) + 1;
  await viewerSupabaseClient.from(DOCUMENTS_TABLE).update({ visits: nextVisits }).eq("id", file.id);
}

function showError(text) {
  const viewer = document.getElementById("viewer");
  viewer.className = "";
  viewer.innerHTML = "<div class='error-message'>" + viewerEscapeHtml(text) + "</div>";
}

function viewerEscapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text || "");
  return div.innerHTML;
}
