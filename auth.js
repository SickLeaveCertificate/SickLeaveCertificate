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
