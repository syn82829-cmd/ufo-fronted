export function channelUrl(username) {
  const name = String(username || "").replace(/^@/, "")
  return "https://t.me/" + (/^[a-zA-Z0-9_]{5,32}$/.test(name) ? name : "giftonchanneI")
}
