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

if (typeof document !== "undefined") {
  const page = document.getElementById("orkut-page");
  if (page) {
    const updatesSection = page.querySelector(".orkut-updates");
    const updateInput = page.querySelector("#update-text");
    const postButton = page.querySelector("#post-update");
    const cancelButton = page.querySelector("#cancel-update");
    const composeStatus = page.querySelector("#compose-status");
    const updatesStatus = page.querySelector("#updates-status");
    const updatesList = page.querySelector("#updates-list");
    const emptyState = page.querySelector(".orkut-empty");
    const friendsSection = page.querySelector("#friends-search").closest("section");
    const friendsSearch = page.querySelector("#friends-search");
    const friendsHeading = page.querySelector("#friends-heading");
    const friendsStatus = page.querySelector("#friends-status");
    const friendsList = page.querySelector("#friends-list");
    let friendsController;
    let friendsDebounce;
    let updatesRequestId = 0;
    let currentUpdates = [];

    async function apiRequest(url, options) {
      const response = await fetch(url, options);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível concluir a solicitação.");
      return payload;
    }

    function setBusy(section, busy) {
      section.setAttribute("aria-busy", String(busy));
    }

    function showFeed(updates) {
      currentUpdates = updates;
      updatesList.replaceChildren();
      updates.forEach((update) => {
        const item = document.createElement("li");
        item.className = "orkut-update-item";
        const text = document.createElement("p");
        text.textContent = update.text;
        const time = document.createElement("time");
        time.dateTime = update.createdAt;
        time.textContent = new Date(update.createdAt).toLocaleString("pt-BR");
        item.append(text, time);
        updatesList.append(item);
      });
      emptyState.hidden = updates.length > 0;
      updatesStatus.textContent = "";
    }

    async function loadUpdates() {
      const requestId = ++updatesRequestId;
      setBusy(updatesSection, true);
      updatesStatus.textContent = "Carregando atualizações…";
      try {
        const result = await apiRequest("/api/updates");
        if (requestId !== updatesRequestId) return;
        const existingIds = new Set(currentUpdates.map((update) => update.id));
        showFeed([
          ...currentUpdates,
          ...result.data.filter((update) => !existingIds.has(update.id))
        ]);
      } catch (error) {
        if (requestId === updatesRequestId) {
          updatesStatus.textContent = `Não foi possível carregar as atualizações: ${error.message}`;
        }
      } finally {
        if (requestId === updatesRequestId) setBusy(updatesSection, false);
      }
    }

    async function loadFriends(query) {
      friendsController?.abort();
      friendsController = new AbortController();
      const controller = friendsController;
      setBusy(friendsSection, true);
      friendsStatus.textContent = "Carregando amigos…";
      try {
        const result = await apiRequest(`/api/friends?query=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        friendsList.replaceChildren();
        result.data.forEach((friend) => {
          const item = document.createElement("li");
          item.className = "orkut-friend-item";
          item.textContent = friend.name;
          friendsList.append(item);
        });
        friendsHeading.textContent = `amigos (${result.meta.total})`;
        friendsStatus.textContent = result.meta.total ? "" : "Nenhum amigo encontrado.";
      } catch (error) {
        if (error.name !== "AbortError") friendsStatus.textContent = `Não foi possível carregar os amigos: ${error.message}`;
      } finally {
        if (!controller.signal.aborted) setBusy(friendsSection, false);
      }
    }

    postButton.addEventListener("click", async () => {
      const draft = updateInput.value;
      const text = draft.trim();
      if (!text || text.length > 2000) {
        composeStatus.textContent = "Escreva uma atualização de até 2000 caracteres.";
        updateInput.focus();
        return;
      }
      postButton.disabled = true;
      composeStatus.textContent = "Publicando…";
      try {
        const result = await apiRequest("/api/updates", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text })
        });
        if (updateInput.value === draft) updateInput.value = "";
        showFeed([result.data, ...currentUpdates.filter((update) => update.id !== result.data.id)]);
        composeStatus.textContent = "Atualização publicada.";
      } catch (error) {
        composeStatus.textContent = `Não foi possível publicar: ${error.message}`;
      } finally {
        postButton.disabled = false;
      }
    });

    cancelButton.addEventListener("click", () => {
      updateInput.value = "";
      composeStatus.textContent = "";
      updateInput.focus();
    });

    friendsSearch.addEventListener("input", () => {
      clearTimeout(friendsDebounce);
      friendsDebounce = setTimeout(() => loadFriends(friendsSearch.value), 250);
    });

    loadUpdates();
    loadFriends("");
  }
}
