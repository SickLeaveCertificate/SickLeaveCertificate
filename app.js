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
