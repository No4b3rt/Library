// Helpers pasted into a chatgpt.com conversation tab (browser devtools / Claude in Chrome javascript_tool)
// to generate exercise thumbnails on the free ChatGPT plan, one image per prompt.
//   __run('<slug>', '<full prompt>')  -> sends the prompt, starts waiting for the image in the background
//   await __wait()                     -> 'saved <slug> <bytes> <px>' once the PNG is downloaded as
//                                         Downloads/tanqthumb_<slug>.png; 'running ...' = call again;
//                                         'pending; ... last=<text>' = no image (e.g. "You're out of images")
// Calls are kept short because the devtools protocol times out a single evaluation after ~45 s.
window.__imgs = () => [...document.querySelectorAll('main img[alt^="Generated image"]')];
window.__send = async (text) => {
  const ed = document.querySelector('div.ProseMirror[contenteditable="true"]');
  if (!ed) return 'no composer';
  ed.focus();
  document.execCommand('selectAll');
  document.execCommand('insertText', false, text);
  await new Promise((r) => setTimeout(r, 500));
  const btn = document.querySelector('[data-testid="send-button"]') || document.querySelector('button[aria-label*="Send"]');
  if (!btn) return 'no send button';
  window.__before = __imgs().length;
  btn.click();
  return 'sent, before=' + window.__before;
};
window.__save = async (slug, maxMs = 150000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const L = __imgs();
    const stop = document.querySelector('[data-testid="stop-button"]');
    if (L.length > window.__before && !stop) {
      const i = L[L.length - 1];
      if (i.complete && i.naturalWidth > 500) {
        const b = await fetch(i.src).then((r) => r.blob());
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'tanqthumb_' + slug + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return 'saved ' + slug + ' ' + b.size + ' ' + i.naturalWidth;
      }
    }
    if (!stop && Date.now() - t0 > 20000) {
      const last = [...document.querySelectorAll('[data-message-author-role="assistant"]')].pop();
      const txt = last ? last.innerText : '';
      if (/out of images|not enough usage|limit/i.test(txt)) return 'pending; limit; last=' + txt.slice(0, 200);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  const last = [...document.querySelectorAll('[data-message-author-role="assistant"]')].pop();
  return 'pending; timeout; last=' + (last ? last.innerText.slice(0, 200) : '');
};
window.__run = (slug, text) => {
  window.__last = 'running ' + slug;
  __send(text).then((r) => (r.startsWith('sent') ? __save(slug) : r)).then((r) => (window.__last = r), (e) => (window.__last = 'err ' + e));
  return 'started ' + slug;
};
window.__wait = async (ms = 35000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms && String(window.__last).startsWith('running')) await new Promise((r) => setTimeout(r, 1000));
  return window.__last;
};
'helpers ready';
