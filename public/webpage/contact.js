function syncContactTheme() {
  const root = document.documentElement;
  const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
  let dark = systemDark;
  try {
    const theme = localStorage.getItem("theme");
    if (theme === "dark" || theme === "light") dark = theme === "dark";
    const hue = localStorage.getItem("hue");
    if (hue && Number.isFinite(Number(hue))) root.style.setProperty("--hue", String(Number(hue)));
    else root.style.removeProperty("--hue");
  } catch { /* 系统配色仍可使用。 */ }
  root.classList.toggle("dark", dark);
}
syncContactTheme();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncContactTheme);
window.addEventListener("storage", syncContactTheme);
document.addEventListener("DOMContentLoaded", () => {
  const status = document.querySelector(".feedback");
  for (const address of document.querySelectorAll(".address")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.textContent = "复制";
    button.setAttribute("aria-label", "复制 " + address.textContent);
    let resetLabel;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address.textContent);
        button.textContent = "已复制";
        status.textContent = "已复制 " + address.textContent;
      } catch {
        const range = document.createRange();
        range.selectNodeContents(address);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = "已选中";
        status.textContent = "已选中邮箱地址，请手动复制。";
      }
      clearTimeout(resetLabel);
      resetLabel = setTimeout(() => { button.textContent = "复制"; }, 2500);
    });
    address.after(button);
  }
});
