const q = selector => document.querySelector(selector);
const zh = document.documentElement.lang === "zh-CN";
const dialog = q("dialog");
const copyLabel = zh ? "复制链接" : "Copy link";
const canonical = q('link[rel="canonical"]').href;

q(".share").onclick = () => {
  const url = encodeURIComponent(canonical);
  q("dialog input").value = canonical;
  q("#shareX").href = "https://twitter.com/intent/tweet?url=" + url + "&text=" + encodeURIComponent(document.title);
  q("#shareLinked").href = "https://www.linkedin.com/sharing/share-offsite/?url=" + url;
  q("#copy").textContent = copyLabel;
  dialog.showModal();
};
q(".close").onclick = () => dialog.close();

async function copy(text, feedback, element) {
  try {
    await navigator.clipboard.writeText(text);
    feedback.textContent = zh ? "已复制" : "Copied";
  } catch {
    if (element.select) element.select();
    else {
      const range = document.createRange();
      range.selectNodeContents(element);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
    feedback.textContent = zh ? "已选中，请手动复制" : "Selected. Copy manually.";
  }
}
q("#copy").onclick = () => copy(canonical, q("#copy"), q("dialog input"));
for (const button of document.querySelectorAll(".copy-prompt")) {
  const prompt = button.previousElementSibling;
  const feedback = button.querySelector("span");
  const initial = feedback.textContent;
  let reset;
  button.onclick = async () => {
    clearTimeout(reset);
    await copy(prompt.textContent, feedback, prompt);
    reset = setTimeout(() => { feedback.textContent = initial; }, 2200);
  };
}

const steps = document.querySelectorAll(".steps button");
for (const button of steps) {
  button.onclick = () => {
    for (const step of steps) step.setAttribute("aria-pressed", String(step === button));
    const image = q("#shot");
    image.src = image.parentElement.href = button.dataset.src;
    image.alt = q("#caption").textContent = button.querySelector("strong").textContent;
  };
}
