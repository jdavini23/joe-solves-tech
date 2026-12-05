import { estimateRange, currency } from "./pricing.js";
import { escapeHTML } from "./escape.js";
import { addRecord, nextId } from "./store.js";

const flow = [
  { key: "service", prompt: "What kind of cleaning do you need?", options: [["Standard clean", "standard"], ["Deep clean", "deep"], ["Move-out clean", "moveout"]] },
  { key: "bedrooms", prompt: "How many bedrooms should we include?", type: "number", min: 1, max: 6, step: 1 },
  { key: "bathrooms", prompt: "And how many bathrooms? You can enter 1.5 or 2.5.", type: "number", min: 1, max: 5, step: 0.5 },
  { key: "frequency", prompt: "Is this one time or recurring?", options: [["One time", "once"], ["Weekly", "weekly"], ["Every two weeks", "biweekly"], ["Monthly", "monthly"]] },
  { key: "name", prompt: "Got it. What name should we put on the estimate?" },
  { key: "email", prompt: "Last step: what email should the owner use to follow up?", type: "email" },
];

let state;

function message(text, role = "bot") {
  const container = document.getElementById("chat-messages");
  const content = role === "user" ? escapeHTML(text) : text;
  container.insertAdjacentHTML("beforeend", `<div class="message message--${role}">${content}</div>`);
  container.scrollTop = container.scrollHeight;
}

function clearOptions() {
  document.querySelectorAll("#chat-messages .quick-replies").forEach((element) => element.remove());
}

// Typed replies on a multiple-choice step match a button's label or value.
function matchOption(items, text) {
  const typed = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!typed) return null;
  const found = items.find(([label, value]) => {
    const name = label.toLowerCase().replace(/[^a-z0-9]/g, "");
    return name === typed || value === typed || (typed.length >= 3 && name.startsWith(typed));
  });
  return found ? found[1] : null;
}

function options(items, choose) {
  const container = document.getElementById("chat-messages");
  const element = document.createElement("div");
  element.className = "quick-replies";
  items.forEach(([label, value]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => { element.remove(); message(label, "user"); choose(value); });
    element.append(button);
  });
  container.append(element);
  container.scrollTop = container.scrollHeight;
}

function ask() {
  const step = flow[state.index];
  if (!step) return finish();
  message(step.prompt);
  const input = document.getElementById("chat-input");
  input.type = step.type === "email" ? "email" : step.type === "number" ? "number" : "text";
  input.step = String(step.step || 1);
  input.placeholder = step.options ? "Pick an option or type it…" : step.type === "number" ? "Enter a number…" : "Type your answer…";
  input.disabled = false;
  if (step.options) options(step.options, (value) => answer(value));
  else input.focus();
}

function answer(value) {
  const step = flow[state.index];
  if (step.options) {
    const choice = step.options.some(([, option]) => option === value) ? value : matchOption(step.options, value);
    if (!choice) {
      message(`I can only price these: ${step.options.map(([label]) => label).join(", ")}. Pick one above.`);
      return;
    }
    clearOptions();
    value = choice;
  }
  if (step.type === "number") {
    const number = Number(value);
    const inSteps = Number.isInteger(number / step.step);
    if (!Number.isFinite(number) || number < step.min || number > step.max || !inSteps) {
      message(step.step < 1 ? `Please enter ${step.min} to ${step.max}, in halves (like 1.5).` : `Please enter a whole number from ${step.min} to ${step.max}.`);
      return;
    }
  }
  if (step.type === "email" && !/^\S+@\S+\.\S+$/.test(value)) {
    message("That email looks incomplete. Please try again.");
    return;
  }
  state.answers[step.key] = step.type === "number" ? Number(value) : value;
  state.index += 1;
  ask();
}

function finish() {
  const record = { id: nextId(), ...state.answers, addons: [], amount: 0, stage: "lead", source: "assistant", createdAt: new Date().toISOString() };
  const range = estimateRange(record);
  record.amount = Math.round((range.low + range.high) / 2);
  addRecord(record);
  message(`Based on Rosebud's demo price sheet, your nonbinding estimate is <strong>${currency(range.low)}–${currency(range.high)}</strong>. Final pricing depends on the home's condition and availability.`);
  message(`I saved this as lead <strong>${record.id}</strong> for the owner to review. No appointment has been promised.`);
  document.getElementById("chat-input").disabled = true;
}

export function restartAssistant() {
  state = { index: 0, answers: {} };
  document.getElementById("chat-messages").innerHTML = "";
  document.getElementById("chat-input").disabled = false;
  message("Hi! I can estimate a home cleaning from Rosebud's approved demo price sheet. I'm a guided form, not a person or an AI, and this is not a binding quote.");
  ask();
}

export function initAssistant() {
  document.getElementById("chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.getElementById("chat-input");
    const value = input.value.trim();
    if (!value || input.disabled) return;
    message(value, "user");
    input.value = "";
    answer(value);
  });
  document.getElementById("restart-chat").addEventListener("click", restartAssistant);
  restartAssistant();
}
