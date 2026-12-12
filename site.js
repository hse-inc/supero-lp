/* 案件の動き（土台の部品＋案件だけの動き）。ページ送りには触らない（swipe.js が担当。AGENTS.md 4）
 * 案件だけの動きは、この下に 2. 3. … と番号を足して書く。土台の部品（1.）は消さない・書き換えない
 */

/* 1. 数字のカウントアップ（土台の部品。v5 11/12。責任者決定「数字は基本カウントアップ」・sp-34。AGENTS.md 2.8）
 *    class="cu" を付けた要素の中の数字を、画面に見えたときに 0 から数え上げ、終わったら元の文字に戻す。
 *    HTML の文字はシートのまま（文言照合に影響しない）。画面から外れたら元の文字に戻し、また見えたら数え直す
 *    数えるもの：整数（「13,000」はカンマを付けたまま数える。「30万円」の 30 も数える）。範囲（13,000円～20,000円）は両端を同時に数える
 *    数えないもの（そのまま残す）：小数（1.5）・0 で始まる数字（05）・全角の数字
 *    style="--cd:1" で始まりを 0.65 秒ずつずらせる
 *    動きを減らす設定（prefers-reduced-motion）では数えない。自動操作のブラウザ（検査の道具。navigator.webdriver）でも数えない
 *    （検査が数えている途中の短い文字で測らないように。検査は最後の文字で測る）
 */
(() => {
  const els = document.querySelectorAll('.cu');
  if (!els.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver) return;
  const DUR = 1100, START = 300, STEP = 650;
  const NUM = /\d+(?:,\d{3})*(?:\.\d+)?/g;
  const fmt = (src, k) => src.replace(NUM, (m) => {
    if (m.includes('.') || /^0\d/.test(m)) return m;
    const v = Math.round(Number(m.replace(/,/g, '')) * k);
    return m.includes(',') ? v.toLocaleString('en-US') : String(v);
  });
  const texts = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const out = [];
    while (w.nextNode()) if (/\d/.test(w.currentNode.data)) out.push({ n: w.currentNode, orig: w.currentNode.data });
    return out;
  };
  const stop = (el) => {
    clearTimeout(el._cuT); cancelAnimationFrame(el._cuR);
    (el._cuN || []).forEach((x) => { x.n.data = x.orig; });
  };
  const run = (el) => {
    stop(el);
    const nodes = el._cuN || (el._cuN = texts(el));
    nodes.forEach((x) => { x.n.data = fmt(x.orig, 0); });
    const delay = START + STEP * (parseFloat(getComputedStyle(el).getPropertyValue('--cd')) || 0);
    el._cuT = setTimeout(() => {
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, Math.max(0, (t - t0) / DUR)), k = 1 - Math.pow(1 - p, 3);
        nodes.forEach((x) => { x.n.data = p < 1 ? fmt(x.orig, k) : x.orig; });
        if (p < 1) el._cuR = requestAnimationFrame(tick);
      };
      el._cuR = requestAnimationFrame(tick);
    }, delay);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    const el = en.target;
    if (en.isIntersecting && !el._cuOn) { el._cuOn = true; run(el); }
    else if (!en.isIntersecting && el._cuOn) { el._cuOn = false; stop(el); }
  }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
})();

/* 2. 動きのプリセット（DNA.md 0.6）：常に動く飾り（pf-float・pf-twinkle）は、そのページが見えている間だけ .is-on
 *    pf-develop（本の枠の写真が現像されるように出る）は、親の .rv が出たときに .is-on */
(() => {
  const pages = document.querySelectorAll('.page');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    en.target.querySelectorAll('.pf-float, .pf-twinkle').forEach((el) => el.classList.toggle('is-on', en.isIntersecting));
  }), { threshold: 0.2 });
  pages.forEach((p) => io.observe(p));
  const mo = new MutationObserver((list) => list.forEach((m) => {
    const el = m.target;
    el.querySelectorAll(':scope .pf-develop').forEach((d) => d.classList.toggle('is-on', el.classList.contains('is-on')));
  }));
  document.querySelectorAll('.rv').forEach((el) => { if (el.querySelector('.pf-develop')) mo.observe(el, { attributes: true, attributeFilter: ['class'] }); });
})();

/* 3. 今のページの印（12/13 作り直し）：見えているページに .is-here、<html data-here="ページの id">（PC の帯の地の色・絵の切り替え）
 *    出てくる動き（style.css 14.）は <html class="anim"> のときだけ。動きを減らす設定・検査の道具（navigator.webdriver）では付けず、そのまま見せる
 *    ページを離れたら .is-here を外し、戻ったときにもう一度動く */
(() => {
  const root = document.documentElement;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.webdriver) root.classList.add('anim');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    en.target.classList.toggle('is-here', en.isIntersecting);
    if (en.isIntersecting) root.dataset.here = en.target.id;
  }), { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('.page').forEach((p) => io.observe(p));
})();

/* 4. 見出しの1字ずつ跳ねる動き（12/13 りょうさん「もっとポップに」）：.jump の中の文字を1字ずつ span.ch に分け、--i に順番を入れる
 *    <html class="anim"> のときだけ（動きを減らす設定・検査の道具では分けない＝文字はそのまま）。span は inline のままなので改行の位置は変わらない
 *    縦中横（.tcy）の中は分けない。順番は 22 字で頭打ち（2 秒以内に出そろう） */
(() => {
  if (!document.documentElement.classList.contains('anim')) return;
  document.querySelectorAll('.jump').forEach((el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes = [];
    while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('.tcy')) nodes.push(w.currentNode);
    let i = 0;
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      for (const ch of n.data) {
        if (/\s/.test(ch)) { frag.append(ch); continue; }
        const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', Math.min(i++, 22)); s.textContent = ch; frag.append(s);
      }
      n.replaceWith(frag);
    });
  });
})();
