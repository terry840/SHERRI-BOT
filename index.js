const TelegramBot = require("node-telegram-bot-api");

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error("Missing BOT_TOKEN environment variable.");
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });
const settings = new Map();

function getSettings(chatId) {
  if (!settings.has(chatId)) {
    settings.set(chatId, {
      welcome: "Welcome {name} to {chat}! ❤️",
      goodbye: "Goodbye {name}! Take care. 👋",
      rules: "Please be respectful, avoid spam, and follow admin instructions.",
      antiLink: false
    });
  }
  return settings.get(chatId);
}

function isGroup(msg) {
  return msg.chat && ["group", "supergroup"].includes(msg.chat.type);
}

async function isAdmin(chatId, userId) {
  try {
    const member = await bot.getChatMember(chatId, userId);
    return ["creator", "administrator"].includes(member.status);
  } catch {
    return false;
  }
}

function displayName(user) {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "there";
}

function formatMessage(template, user, chat) {
  return template
    .replaceAll("{name}", displayName(user))
    .replaceAll("{chat}", chat.title || "this chat")
    .replaceAll("{username}", user.username ? "@" + user.username : displayName(user));
}

bot.onText(/^\/start(?:@\w+)?$/, async (msg) => {
  const text = "🌹 SHERRI BOT is online!\n\nAdd me to your group and make me an admin to use welcome and moderation features.\nUse /help to see commands.";
  bot.sendMessage(msg.chat.id, text);
});

bot.onText(/^\/help(?:@\w+)?$/, (msg) => {
  const text = [
    "🌹 SHERRI BOT — Commands",
    "",
    "General:",
    "/start — Start bot",
    "/help — Show commands",
    "/id — Show chat and user IDs",
    "/rules — Show group rules",
    "/admins — List group admins",
    "",
    "Admin commands (in groups):",
    "/setwelcome your message",
    "/setgoodbye your message",
    "/setrules your rules",
    "/locklinks — Delete messages containing links",
    "/unlocklinks — Disable link filter",
    "",
    "Placeholders: {name}, {username}, {chat}"
  ].join("\n");
  bot.sendMessage(msg.chat.id, text);
});

bot.onText(/^\/id(?:@\w+)?$/, (msg) => {
  bot.sendMessage(msg.chat.id, `Chat ID: ${msg.chat.id}\nYour user ID: ${msg.from.id}`);
});

bot.onText(/^\/rules(?:@\w+)?$/, (msg) => {
  const rules = isGroup(msg) ? getSettings(msg.chat.id).rules : "Add me to a group to view its rules.";
  bot.sendMessage(msg.chat.id, `📜 Group rules:\n${rules}`);
});

bot.onText(/^\/admins(?:@\w+)?$/, async (msg) => {
  if (!isGroup(msg)) return bot.sendMessage(msg.chat.id, "Use this command in a group.");
  try {
    const admins = await bot.getChatAdministrators(msg.chat.id);
    const lines = admins.map(a => `• ${displayName(a.user)}${a.user.username ? " (@" + a.user.username + ")" : ""}`);
    bot.sendMessage(msg.chat.id, "👮 Group admins:\n" + lines.join("\n"));
  } catch {
    bot.sendMessage(msg.chat.id, "I couldn't fetch the admin list. Please make me an admin.");
  }
});

async function adminCommand(msg, key, value) {
  if (!isGroup(msg)) {
    bot.sendMessage(msg.chat.id, "This command only works in a group.");
    return;
  }
  if (!(await isAdmin(msg.chat.id, msg.from.id))) {
    bot.sendMessage(msg.chat.id, "⛔ Only group admins can use this command.");
    return;
  }
  if (!value.trim()) {
    bot.sendMessage(msg.chat.id, "Please add text after the command.");
    return;
  }
  getSettings(msg.chat.id)[key] = value.trim();
  bot.sendMessage(msg.chat.id, "✅ Updated successfully.");
}

bot.onText(/^\/setwelcome(?:@\w+)?(?:\s+([\s\S]+))?$/, (msg, match) => {
  adminCommand(msg, "welcome", match[1] || "");
});
bot.onText(/^\/setgoodbye(?:@\w+)?(?:\s+([\s\S]+))?$/, (msg, match) => {
  adminCommand(msg, "goodbye", match[1] || "");
});
bot.onText(/^\/setrules(?:@\w+)?(?:\s+([\s\S]+))?$/, (msg, match) => {
  adminCommand(msg, "rules", match[1] || "");
});

bot.onText(/^\/locklinks(?:@\w+)?$/, async (msg) => {
  if (!isGroup(msg)) return bot.sendMessage(msg.chat.id, "Use this command in a group.");
  if (!(await isAdmin(msg.chat.id, msg.from.id))) return bot.sendMessage(msg.chat.id, "⛔ Admins only.");
  getSettings(msg.chat.id).antiLink = true;
  bot.sendMessage(msg.chat.id, "🔒 Link filter enabled.");
});

bot.onText(/^\/unlocklinks(?:@\w+)?$/, async (msg) => {
  if (!isGroup(msg)) return bot.sendMessage(msg.chat.id, "Use this command in a group.");
  if (!(await isAdmin(msg.chat.id, msg.from.id))) return bot.sendMessage(msg.chat.id, "⛔ Admins only.");
  getSettings(msg.chat.id).antiLink = false;
  bot.sendMessage(msg.chat.id, "🔓 Link filter disabled.");
});

bot.on("new_chat_members", (msg) => {
  const cfg = getSettings(msg.chat.id);
  for (const user of msg.new_chat_members) {
    if (user.is_bot && user.id === bot.botInfo?.id) continue;
    bot.sendMessage(msg.chat.id, formatMessage(cfg.welcome, user, msg.chat));
  }
});

bot.on("left_chat_member", (msg) => {
  const cfg = getSettings(msg.chat.id);
  const user = msg.left_chat_member;
  if (user && user.id !== bot.botInfo?.id) {
    bot.sendMessage(msg.chat.id, formatMessage(cfg.goodbye, user, msg.chat));
  }
});

bot.on("message", async (msg) => {
  if (!isGroup(msg) || !msg.text || msg.text.startsWith("/")) return;
  const cfg = getSettings(msg.chat.id);
  if (!cfg.antiLink) return;
  if (!/(https?:\/\/|www\.|t\.me\/|telegram\.me\/)/i.test(msg.text)) return;
  if (await isAdmin(msg.chat.id, msg.from.id)) return;
  try {
    await bot.deleteMessage(msg.chat.id, msg.message_id);
  } catch (err) {
    console.error("Could not delete link message. Check bot delete permissions:", err.message);
  }
});

bot.on("polling_error", (err) => console.error("Polling error:", err.message));
bot.on("error", (err) => console.error("Bot error:", err.message));

console.log("🌹 SHERRI BOT is running.");
