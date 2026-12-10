const conversations = [
  { id: "maya", name: "Maya Costa", status: "online", messages: [
    { text: "Oi! Como foi o seu dia?", direction: "received", time: "14:20" },
    { text: "Foi ótimo, obrigado 😊", direction: "sent", time: "14:22" }
  ] },
  { id: "equipe", name: "Equipe de projeto", status: "3 participantes", messages: [
    { text: "A apresentação ficou pronta.", direction: "received", time: "13:45" },
    { text: "Vou revisar agora.", direction: "sent", time: "13:51" }
  ] },
  { id: "leo", name: "Leo Martins", status: "visto por último hoje às 12:08", messages: [
    { text: "Vamos tomar um café esta semana?", direction: "received", time: "12:04" },
    { text: "Combinado! ☕", direction: "sent", time: "12:08" }
  ] }
];
let selectedConversationId = conversations[0].id;

let nextContactId = 1;

function addContact(items, values) {
  const name = values.name.trim();
  const phone = values.phone.trim();
  const email = values.email.trim();
  if (!name || !phone || !email) return null;
  let id;
  do {
    id = `contact-${nextContactId++}`;
  } while (items.some((item) => item.id === id));
  const contact = {
    id,
    name,
    phone,
    email,
    status: "novo contato",
    messages: []
  };
  items.push(contact);
  return contact;
}

function sendMessage(items, conversationId, text) {
  const value = text.trim();
  const conversation = items.find((item) => item.id === conversationId);
  if (!value || !conversation) return null;
  const message = {
    text: value,
    direction: "sent",
    time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  };
  conversation.messages.push(message);
  return message;
}

function focusSelectedConversation(list) {
  const selectedButton = list.querySelector('.conversation[aria-current="true"]');
  if (selectedButton) selectedButton.focus();
}

function focusAfterConversationSelection(list, backButton, isMobile) {
  if (isMobile) {
    backButton.focus();
    return;
  }
  focusSelectedConversation(list);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { addContact, sendMessage, focusSelectedConversation, focusAfterConversationSelection };
}

if (typeof document !== "undefined") {
  const shell = document.getElementById("app-shell");
  const list = document.getElementById("conversation-list");
  const messages = document.getElementById("messages");
  const chatName = document.getElementById("chat-name");
  const chatStatus = document.getElementById("chat-status");
  const chatAvatar = document.getElementById("chat-avatar");
  const composer = document.getElementById("composer");
  const input = document.getElementById("message-input");
  const backButton = document.getElementById("back-button");
  const openContactButton = document.getElementById("open-contact-button");
  const contactDialog = document.getElementById("contact-dialog");
  const contactForm = document.getElementById("contact-form");
  const contactError = document.getElementById("contact-error");

  function initials(name) {
    return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  }

  function renderConversationList() {
    list.replaceChildren();
    conversations.forEach((conversation) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "conversation";
      button.setAttribute("aria-current", String(conversation.id === selectedConversationId));
      const avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.textContent = initials(conversation.name);
      const copy = document.createElement("span");
      copy.className = "conversation-copy";
      const name = document.createElement("strong");
      name.textContent = conversation.name;
      const preview = document.createElement("span");
      preview.textContent = conversation.messages.at(-1)?.text ?? "";
      copy.append(name, preview);
      button.append(avatar, copy);
      button.addEventListener("click", () => {
        selectedConversationId = conversation.id;
        shell.classList.add("mobile-chat-open");
        render();
        focusAfterConversationSelection(list, backButton, window.matchMedia("(max-width: 700px)").matches);
      });
      list.append(button);
    });
  }

  function renderChat() {
    const conversation = conversations.find((item) => item.id === selectedConversationId);
    if (!conversation) return;
    chatName.textContent = conversation.name;
    chatStatus.textContent = conversation.status;
    chatAvatar.textContent = initials(conversation.name);
    messages.replaceChildren();
    conversation.messages.forEach((message) => {
      const bubble = document.createElement("article");
      bubble.className = `message ${message.direction}`;
      const text = document.createElement("p");
      text.textContent = message.text;
      const time = document.createElement("time");
      time.textContent = message.time;
      bubble.append(text, time);
      messages.append(bubble);
    });
    messages.scrollTop = messages.scrollHeight;
  }

  function render() {
    renderConversationList();
    renderChat();
  }

  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = sendMessage(conversations, selectedConversationId, input.value);
    if (!message) return;
    input.value = "";
    render();
    input.focus();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      composer.requestSubmit();
    }
  });

  backButton.addEventListener("click", () => {
    shell.classList.remove("mobile-chat-open");
    focusSelectedConversation(list);
  });

  openContactButton.addEventListener("click", () => {
    contactError.textContent = "";
    contactForm.reset();
    contactDialog.showModal();
    contactForm.elements.namedItem("name").focus();
  });

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const contact = addContact(conversations, {
      name: contactForm.elements.namedItem("name").value,
      phone: contactForm.elements.namedItem("phone").value,
      email: contactForm.elements.namedItem("email").value
    });
    if (!contact) {
      contactError.textContent = "Preencha nome, telefone e e-mail.";
      return;
    }
    renderConversationList();
    contactDialog.close();
  });

  contactDialog.addEventListener("close", () => openContactButton.focus());

  render();
}
