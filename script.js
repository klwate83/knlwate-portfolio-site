const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

navToggle?.addEventListener("click", () => {
  const expanded = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!expanded));
  navLinks?.classList.toggle("open");
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks?.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

const observer = typeof IntersectionObserver === "function" && new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  },
  { threshold: 0.14 }
);

document.querySelectorAll(".reveal").forEach((el) => {
  if (observer) observer.observe(el);
  else el.classList.add("visible");
});

const yearElement = document.getElementById("year");
if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

/* EmailJS Configuration */
const EMAILJS_SERVICE_ID = "service_jifgpoj";
const EMAILJS_TEMPLATE_ID = "template_xtok9cc";
const EMAILJS_PUBLIC_KEY = "37o18MU5-ou0Vy2FD";

const PORTFOLIO_EMAIL = "klwate@live.co.za";
const EMAIL_CONFIRMATION = "Enquiry accepted for sending. Thank you for reaching out.";
const EMAIL_FALLBACK = "This site couldn’t confirm sending your enquiry. Open an email draft instead, then press Send in your email app.";

function enquiryBody({ name, email, phone, opportunityType, message }) {
  return [
    "Name: " + name, "Email: " + email,
    ...(phone ? ["Phone: " + phone] : []),
    ...(opportunityType ? ["Enquiry type: " + opportunityType] : []),
    "", message,
  ].join("\r\n");
}

function emailDraft(data) {
  return "mailto:" + PORTFOLIO_EMAIL + "?subject=" +
    encodeURIComponent("Portfolio enquiry") + "&body=" + encodeURIComponent(enquiryBody(data));
}

async function sendEnquiry(data) {
  if (typeof emailjs === "undefined") throw new Error("EmailJS SDK is not available");
  const response = await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
    to_email: PORTFOLIO_EMAIL,
    title: "Portfolio enquiry",
    name: data.name,
    email: data.email,
    from_name: data.name,
    from_email: data.email,
    reply_to: data.email,
    phone: data.phone || "",
    opportunity_type: data.opportunityType || "",
    message: enquiryBody(data),
    source: data.source,
  }, { publicKey: EMAILJS_PUBLIC_KEY });
  if (!Number.isInteger(response?.status) || response.status < 200 || response.status >= 300) {
    throw new Error("Email service did not confirm acceptance");
  }
}

function logEnquiryError(error) {
  const status = Number.isInteger(error?.status) ? error.status : "unavailable";
  const reason = String(error?.text || error?.message || "Unknown error")
    .replace(/[^\s<>@]+@[^\s<>@]+/g, "[address]").slice(0, 220);
  console.error(`Portfolio mail service [${status}]: ${reason}`);
}

const contactForm = document.getElementById("contactForm");
const contactStatus = document.getElementById("contactStatus");
const contactEmailFallback = document.getElementById("contactEmailFallback");
contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = contactForm.querySelector("button[type='submit']");
  if (button.disabled) return;
  const fields = new FormData(contactForm);
  const data = {
    name: String(fields.get("name") || "").trim(),
    email: String(fields.get("email") || "").trim(),
    message: String(fields.get("message") || "").trim(),
    source: "Portfolio contact form"
  };
  if (!data.name || !data.email || !data.message) {
    contactStatus.textContent = "Please enter your name, email and message.";
    return;
  }
  button.disabled = true;
  contactStatus.textContent = "Sending…";
  contactEmailFallback.hidden = true;
  try {
    await sendEnquiry(data);
    contactStatus.textContent = EMAIL_CONFIRMATION;
    contactForm.reset();
  } catch (error) {
    logEnquiryError(error);
    contactStatus.textContent = EMAIL_FALLBACK;
    contactEmailFallback.href = emailDraft(data);
    contactEmailFallback.hidden = false;
  } finally {
    button.disabled = false;
  }
});

const launcher = document.getElementById("floatingBotLauncher");
const panel = document.getElementById("floatingBotPanel");
const closeAssistant = document.getElementById("floatingBotClose");
const chat = document.getElementById("floatingBotWindow");
const botForm = document.getElementById("floatingBotForm");
const botInput = document.getElementById("floatingBotInput");
const botSend = botForm?.querySelector("button[type='submit']");
const botReset = document.getElementById("floatingBotReset");
const fallback = document.getElementById("floatingFallback");
const fallbackLink = document.getElementById("floatingFallbackLink");
const steps = [
  { field: "name", prompt: "What’s your name?", limit: 100, valid: v => v.length >= 2 },
  { field: "email", prompt: "Which email address should Keletso reply to?", limit: 200, inputMode: "email", valid: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(v) },
  { field: "phone", prompt: "Phone number (optional). Enter a local or international number, or type Skip and press Send.", limit: 32, valid: v => v === "" || /^[+()\d .-]{6,32}$/.test(v) && v.replace(/\D/g, "").length >= 6 },
  { field: "opportunityType", prompt: "What’s the enquiry about? For example: hiring, consulting, an AI project or general enquiry.", limit: 120, valid: v => v.length >= 3 },
  { field: "message", prompt: "What would you like to discuss? Press Send to submit this enquiry.", limit: 1200, valid: v => v.length >= 3 },
];
let index = 0;
let lead = {};
let sending = false;
let started = false;

function addMessage(text, sender = "bot") {
  const message = document.createElement("div");
  message.className = "floating-message " + sender;
  message.textContent = text;
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;
}

function promptStep() {
  const next = steps[index];
  addMessage(next.prompt);
  botInput.disabled = false;
  botSend.disabled = false;
  botInput.inputMode = next.inputMode || "text";
  botInput.maxLength = next.limit;
  botInput.placeholder = next.field === "phone" ? "Optional: type Skip" : "Type your response…";
  botInput.focus();
}

function startAssistant() {
  if (sending) return;
  started = true;
  index = 0;
  lead = { source: "Portfolio Assistant" };
  botInput.value = "";
  fallback.hidden = true;
  fallbackLink.href = "mailto:" + PORTFOLIO_EMAIL;
  chat.replaceChildren();
  addMessage("Hi, I’m Keletso’s portfolio assistant. I can take your enquiry here, or you can email Keletso directly.");
  promptStep();
}

function setPanel(open) {
  panel.classList.toggle("open", open);
  launcher.setAttribute("aria-expanded", String(open));
  if (!open) launcher.focus();
  else if (!started) startAssistant();
  else if (!botInput.disabled) botInput.focus();
  else closeAssistant.focus();
}

launcher?.addEventListener("click", () => setPanel(!panel.classList.contains("open")));
closeAssistant?.addEventListener("click", () => setPanel(false));
panel?.addEventListener("keydown", e => { if (e.key === "Escape") setPanel(false); });
botReset?.addEventListener("click", startAssistant);
botForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const step = steps[index];
  if (!step || sending) return;
  let value = botInput.value.trim();
  if (step.field === "phone" && /^skip$/i.test(value)) value = "";
  if (!step.valid(value)) {
    addMessage(step.field === "email" ? "Enter a valid reply email address." :
      step.field === "phone" ? "Enter a phone number or type Skip." : "Please add a little more detail.", "error");
    botInput.focus();
    return;
  }
  lead[step.field] = value;
  addMessage(value || "Skipped", "user");
  index++;
  botInput.value = "";
  if (index < steps.length) {
    promptStep();
    return;
  }
  sending = true;
  botInput.disabled = true;
  botSend.disabled = true;
  botReset.disabled = true;
  botInput.placeholder = "Sending enquiry…";
  try {
    await sendEnquiry(lead);
    addMessage(EMAIL_CONFIRMATION);
    botInput.placeholder = "Restart to send another enquiry";
  } catch (error) {
    logEnquiryError(error);
    addMessage(EMAIL_FALLBACK, "error");
    fallbackLink.href = emailDraft(lead);
    fallback.hidden = false;
    botInput.placeholder = "Sending could not be confirmed";
    if (panel.classList.contains("open")) fallbackLink.focus();
  } finally {
    sending = false;
    botReset.disabled = false;
  }
});
