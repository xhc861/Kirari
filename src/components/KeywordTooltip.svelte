<script lang="ts">
import { onMount, tick } from "svelte";

type Definition = {title:string; description:string; url?:string};
let glossary: Record<string,Definition> = {};
let entry: Definition | undefined;
let link = "";
let active: HTMLButtonElement | null = null;
let panel: HTMLDivElement;
let delay: ReturnType<typeof setTimeout>;

function close() {
    clearTimeout(delay);
    active?.setAttribute("aria-expanded","false");
    active = null;
    entry = undefined;
    panel?.hidePopover?.();
}

function position() {
    if (!active || !entry) return;
    const rect = active.getBoundingClientRect(), tip = panel.getBoundingClientRect();
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    if (rect.bottom < 0 || rect.top > h) { close(); return; }
    const top = rect.bottom + 6 + tip.height <= h - 8 ? rect.bottom + 6 : rect.top - tip.height - 6;
    panel.style.left = Math.max(8, Math.min(rect.left, w - tip.width - 8)) + "px";
    panel.style.top = Math.max(8, Math.min(top, h - tip.height - 8)) + "px";
}

async function open(target: HTMLButtonElement) {
    clearTimeout(delay);
    active?.setAttribute("aria-expanded","false");
    active = target;
    target.setAttribute("aria-expanded","true");
    entry = glossary[target.dataset.keyword!];
    link = "";
    if (entry?.url) {
        try {
            const href = new URL(entry.url,location.href);
            if (["http:","https:"].includes(href.protocol)) link = href.href;
        } catch { /* A definition is still readable without its source link. */ }
    }
    await tick();
    if (target !== active) return;
    panel.showPopover?.();
    position();
}

function scheduleClose() { clearTimeout(delay); delay = setTimeout(close,180); }
function createHighlight(match: string, keyword: string) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "keyword-highlight";
    button.dataset.keyword = keyword;
    button.textContent = match;
    button.setAttribute("aria-controls","word-definition");
    button.setAttribute("aria-expanded","false");
    button.addEventListener("click", () => { open(button); });
    button.addEventListener("pointerenter", e => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(delay); delay = setTimeout(() => open(button),250);
    });
    button.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") scheduleClose(); });
    return button;
}

onMount(() => {
    const article = document.querySelector(".markdown-content");
    if (!article) return;
    const controller = new AbortController();
    const {signal} = controller;
    async function load(root: Element) {
        try {
            const response = await fetch("/glossary.json",{signal});
            if (!response.ok) return;
            const data = await response.json();
            if (signal.aborted) return;
            glossary = data.keywords ?? {};
            processArticleContent(root);
        } catch { /* A missing glossary leaves the original text in place. */ }
    }
    load(article);
    document.addEventListener("pointerdown", event => {
        if (active && event.target instanceof Node && !active.contains(event.target) && !panel.contains(event.target)) close();
    },{signal});
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && active) {const button=active; close(); button.focus({preventScroll:true});}
    },{signal});
    window.addEventListener("scroll",position,{passive:true,signal});
    window.addEventListener("resize",position,{signal});
    return () => {controller.abort();clearTimeout(delay);};
});
function processArticleContent(article: Element) {
	const keywords = Object.keys(glossary).filter(Boolean).sort((a, b) => b.length - a.length);
	if (!keywords.length) return;
	const names = new Map(keywords.map((key) => [key.toLowerCase(), key]));
	const escaped = keywords.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	const pattern = new RegExp(escaped.join("|"), "gi");
	const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
	const nodes: Text[] = [];
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		const parent = node.parentElement;
		if (parent?.closest("p, h1, h2, h3, h4, h5, h6, li, td, th")
			&& !parent.closest("a, button, summary, pre, code, script, style, .keyword-highlight")) {
			nodes.push(node);
		}
	}

	for (const node of nodes) {
		const text = node.data;
		let offset = 0;
		const fragment = document.createDocumentFragment();
		for (const match of text.matchAll(pattern)) {
			const keyword = names.get(match[0].toLowerCase());
			if (!keyword) continue;
			fragment.append(text.slice(offset, match.index), createHighlight(match[0], keyword));
			offset = match.index + match[0].length;
		}
		if (offset) {
			fragment.append(text.slice(offset));
			node.replaceWith(fragment);
		}
	}
}
</script>

<div bind:this={panel} id="word-definition" popover="manual" class:shown={Boolean(entry)}
     on:pointerenter={() => clearTimeout(delay)} on:pointerleave={event => {if(event.pointerType === "mouse") scheduleClose();}}>
    {#if entry}
        <strong>{entry.title}</strong><p>{entry.description}</p>
        {#if link}<a href={link} target="_blank" rel="noopener noreferrer">查看来源 ↗</a>{/if}
        <button type="button" aria-label="关闭释义" on:click={() => {const button=active;close();button?.focus({preventScroll:true});}}>×</button>
    {/if}
</div>

<style>
    :global(.keyword-highlight) { display:inline; border-bottom:1px dotted var(--btn-content); cursor:help; font:inherit; color:inherit; }
    #word-definition {position:fixed; inset:auto; margin:0; width:min(20rem,calc(100vw - 1rem)); max-height:65dvh; overflow:auto; padding:.95rem 2.8rem .95rem 1rem; border:1px solid var(--surface-edge); border-left:3px solid var(--btn-content); border-radius:.7rem; background:var(--card-bg); color:inherit; box-shadow:0 6px 26px #13263833; z-index:99;}
    #word-definition:not(.shown) {display:none;}
    strong {font-family:var(--font-display);}
    p {color:var(--text-secondary); margin:.25rem 0;}
    a {color:var(--btn-content); text-decoration:underline;}
    button {position:absolute; inset:.15rem .15rem auto auto; width:44px; height:44px; font-size:1.3rem;}
</style>
