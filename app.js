const conversations = [
  { id: "maya", name: "Maya Costa", status: "online", preview: "Foi ótimo, obrigado 😄", unread: "•", messages: [
    { text: "Oi! Como foi o seu dia?\n♥ 1", direction: "received", time: "14:20" },
    { text: "▶  ▁▃▆▄▂  0:14", direction: "received", time: "14:21" },
    { text: "Maya Costa\nOi! Como foi o seu dia?", direction: "sent", time: "14:22" },
    { text: "Foi ótimo, obrigado 😄", direction: "sent", time: "14:22" }
  ] },
  { id: "equipe", name: "Equipe de projeto", listTime: "13:45", preview: "Vou revisar agora", unread: "2" },
  { id: "leo", name: "Leo Martins", listTime: "Ontem", preview: "Combinado!" }
];
const selectedConversationId = conversations[0].id;

if (typeof document !== "undefined") {
  const list = document.getElementById("conversation-list");
  const messages = document.getElementById("messages");
  const chatName = document.getElementById("chat-name");
  const chatStatus = document.getElementById("chat-status");
  const chatAvatar = document.getElementById("chat-avatar");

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
      button.disabled = conversation.id !== selectedConversationId;
      const avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.textContent = initials(conversation.name);
      const copy = document.createElement("span");
      copy.className = "conversation-copy";
      const name = document.createElement("strong");
      name.textContent = conversation.name;
      const preview = document.createElement("span");
      preview.textContent = conversation.preview ?? conversation.messages?.at(-1)?.text ?? "";
      const meta = document.createElement("span");
      meta.className = "conversation-meta";
      const timestamp = document.createElement("time");
      const timestampText = conversation.listStatus ?? conversation.listTime ?? conversation.messages?.at(-1)?.time ?? conversation.status;
      meta.append(preview);
      if (conversation.unread) {
        const unread = document.createElement("span");
        unread.className = "unread-count";
        unread.textContent = conversation.unread;
        meta.append(unread);
      }
      if (timestampText) {
        timestamp.textContent = timestampText;
        if (conversation.listStatus) timestamp.className = "online-status";
        meta.append(timestamp);
      }
      copy.append(name, meta);
      button.append(avatar, copy);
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
    const dateSeparator = document.createElement("div");
    dateSeparator.className = "date-separator";
    dateSeparator.textContent = "Hoje";
    messages.append(dateSeparator);
    conversation.messages.forEach((message) => {
      const bubble = document.createElement("article");
      bubble.className = `message ${message.direction}`;
      const text = document.createElement("p");
      text.textContent = message.text;
      const time = document.createElement("time");
      time.textContent = message.time;
      bubble.append(text, time);
      if (message.direction === "sent") {
        const receipt = document.createElement("span");
        receipt.className = "read-receipt";
        receipt.setAttribute("aria-label", "Lida");
        receipt.textContent = "✓✓";
        time.append(" ", receipt);
      }
      messages.append(bubble);
    });
    messages.scrollTop = messages.scrollHeight;
  }

  function render() {
    renderConversationList();
    renderChat();
  }

  render();
}
