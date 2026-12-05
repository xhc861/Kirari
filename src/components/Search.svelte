<script lang="ts">
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import Icon, { type IconifyIcon } from "@iconify/svelte";
export let searchIcon: IconifyIcon;
import { url } from "@utils/url-utils";
import { onMount, tick } from "svelte";
import type { Pagefind, SearchResult } from "@/global";


/** 搜索历史，只存本机 */
const HISTORY_KEY = "kirari:search-history";
const HISTORY_MAX = 6;
let history: string[] = [];
/** 搜过但没结果 —— 用于区分「还没搜」和「搜了没找到」 */
let searched = false;

function loadHistory() {
	try {
		const raw = localStorage.getItem(HISTORY_KEY);
		const saved = raw ? JSON.parse(raw) : [];
		history = Array.isArray(saved) ? saved.filter((v) => typeof v === "string").slice(0, HISTORY_MAX) : [];
	} catch {
		history = [];
	}
}

function rememberQuery(q: string) {
	const k = q.trim();
	if (!k) return;
	history = [k, ...history.filter((h) => h !== k)].slice(0, HISTORY_MAX);
	try {
		localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
	} catch {
		/* 隐私模式下写不进去，历史只在本次会话有效 */
	}
}

function clearHistory() {
	history = [];
	try {
		localStorage.removeItem(HISTORY_KEY);
	} catch {}
}
let keyword = "";
let result: SearchResult[] = [];
let isSearching = false;
let failed = false;
let open = false;
let mobileInput: HTMLInputElement;
let panel: HTMLDivElement;

function fitMobilePanel() {
    if (!panel || !mobileInput?.offsetWidth) return;
    const viewport = window.visualViewport;
    const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
    panel.style.setProperty("--search-space", Math.max(0, bottom - panel.getBoundingClientRect().top - 12) + "px");
}

function closeMobileSearch() {
    open = false;
    document.getElementById("search-switch")?.focus({ preventScroll: true });
}
let timer: ReturnType<typeof setTimeout>;
let request = 0;
let pagefind: Promise<Pagefind> | undefined;

const fakeResult: SearchResult[] = [
	{
		url: url("/"),
		meta: {
			title: "This Is a Fake Search Result",
		},
		excerpt:
			"Because the search cannot work in the <mark>dev</mark> environment.",
	},
	{
		url: url("/"),
		meta: {
			title: "If You Want to Test the Search",
		},
		excerpt: "Try running <mark>npm build && npm preview</mark> instead.",
	},
];

async function loadPagefind(): Promise<Pagefind> {
	const scriptUrl = url("/pagefind/pagefind.js");
	const index = await import(/* @vite-ignore */ scriptUrl);
	await index.options({ excerptLength: 20 });
	return index;
}

async function search(query: string, id: number) {
	try {
		let matches = fakeResult;
		if (import.meta.env.PROD) {
			pagefind ??= loadPagefind().catch((error) => {
				pagefind = undefined;
				throw error;
			});
			const index = await pagefind;
			if (id !== request) return;
			const response = await index.search(query);
			if (id !== request) return;
			matches = await Promise.all(response.results.map((item) => item.data()));
		}
		if (id !== request) return;
		result = matches;
		searched = true;
		if (matches.length) rememberQuery(query);
	} catch (error) {
		if (id !== request) return;
		console.error("Search error:", error);
		failed = true;
	} finally {
		if (id === request) isSearching = false;
	}
}

function updateQuery(value: string, mobile = false) {
	keyword = value;
	const query = value.trim();
	const id = ++request;
	clearTimeout(timer);
	result = [];
	searched = false;
	failed = false;
	isSearching = Boolean(query);
	open = mobile || Boolean(query) || history.length > 0;
	if (query) timer = setTimeout(() => search(query, id), 160);
}

async function togglePanel() {
	open = !open;
	if (open) {
		await tick();
		mobileInput.focus({preventScroll: true});
		fitMobilePanel();
	}
}

function handleOutsideClick(event: MouseEvent) {
	// 重试或历史按钮可能在点击过程中卸载，事件路径仍包含原来的面板。
	const inside = event.composedPath().some((el) =>
		el instanceof Element && el.matches("#search-panel, #search-bar, #search-switch"),
	);
	if (!inside) open = false;
}

// Pagefind 摘要只保留高亮标记，正文（包括 HTML 示例）交给 Svelte 作为文本渲染。
function excerptParts(excerpt: string) {
	const decoder = document.createElement("textarea");
	let marked = false;
	return excerpt.split(/(<\/?mark>)/g).flatMap((part) => {
		if (part === "<mark>" || part === "</mark>") {
			marked = part === "<mark>";
			return [];
		}
		const text = part.replace(/&(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);/gi, (entity) => {
			decoder.innerHTML = entity;
			return decoder.value;
		});
		return [{ text, marked }];
	});
}

onMount(() => {
	loadHistory();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", fitMobilePanel);
    document.addEventListener("swup:page:view", closeAfterNavigation);
    function closeAfterNavigation() { open = false; }
    return () => {
        viewport?.removeEventListener("resize", fitMobilePanel);
        document.removeEventListener("swup:page:view", closeAfterNavigation);
		clearTimeout(timer);
		request++;
	};
});
</script>

<svelte:window on:click={handleOutsideClick} on:keydown={(event) => {
    if (event.key === "Escape" && open) {
        if (document.getElementById("search-panel")?.contains(document.activeElement)) {
            const trigger = mobileInput.offsetWidth ? "search-switch" : "desktop-search-input";
            document.getElementById(trigger)?.focus();
        }
        open = false;
    }
}} />

<!-- search bar for desktop view -->
<div id="search-bar" class="hidden lg:flex transition-all items-center h-11 mr-2 rounded-lg
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
">
    <Icon icon={searchIcon} class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
    <input id="desktop-search-input" aria-label={i18n(I18nKey.search)} placeholder={i18n(I18nKey.search)} value={keyword}
           on:input={(e) => updateQuery(e.currentTarget.value)} on:focus={() => open = Boolean(keyword.trim()) || history.length > 0}
           class="transition-all pl-10 text-sm bg-transparent outline-0
         h-full w-36 focus:w-44 text-black/50 dark:text-white/50"
    >
</div>

<!-- toggle btn for phone/tablet view -->
<button on:click={togglePanel} aria-label={i18n(I18nKey.search)} aria-controls="search-panel" aria-expanded={open} id="search-switch"
        class="btn-plain scale-animation lg:hidden! rounded-lg w-11 h-11 active:scale-90">
    <Icon icon={searchIcon} class="text-[1.25rem]"></Icon>
</button>

<!-- search panel -->
<div id="search-panel" bind:this={panel} inert={!open} class:float-panel-closed={!open} class="float-panel search-panel absolute md:w-[30rem]
top-20 left-4 md:left-[unset] right-4 shadow-2xl rounded-2xl p-2">

    <!-- search bar inside panel for phone/tablet -->
    <div class="mobile-query lg:hidden">
    <div id="search-bar-inside" class="flex relative lg:hidden transition-all items-center h-11 rounded-xl
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
  ">
        <Icon icon={searchIcon} class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
        <input aria-label={i18n(I18nKey.search)} type="search" enterkeyhint="search" placeholder={i18n(I18nKey.search)} bind:this={mobileInput} value={keyword}
               on:input={(e) => updateQuery(e.currentTarget.value, true)}
               class="pl-10 absolute inset-0 text-sm bg-transparent outline-0
               w-full text-black/75 dark:text-white/75"
        >
    </div>

    <button class="search-cancel" type="button" on:click={closeMobileSearch}>取消</button>
    </div>

    <!-- 空输入时给出搜索历史 -->
    {#if !keyword.trim() && history.length > 0}
        <div class="search-aux">
            <div class="search-aux-head">
                <span>最近搜索</span>
                <button type="button" class="search-clear" on:click={clearHistory}>清空</button>
            </div>
            <div class="search-history">
                {#each history as h}
                    <button type="button" class="search-chip" on:click={() => updateQuery(h)}>{h}</button>
                {/each}
            </div>
        </div>
    {/if}

    <!-- 搜了但没找到：给出反馈而不是让面板消失 -->
    {#if isSearching}
        <div class="search-aux" role="status">正在搜索…</div>
    {:else if failed}
        <div class="search-aux" role="status">搜索暂时无法使用。<button class="search-chip" on:click={() => updateQuery(keyword)}>重试</button></div>
    {:else if searched && keyword.trim() && result.length === 0}
        <div class="search-aux search-empty">
            <div class="search-empty-title">没有找到「{keyword}」</div>
            <div class="search-empty-hint"><a href={url("/works/posts/")}>查看文章归档</a></div>
        </div>
    {/if}

    <!-- search results -->
    {#each result as item}
        <a href={item.url}
           class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]">
            <div class="transition text-90 inline-flex font-bold group-hover:text-[var(--primary)]">
                {item.meta.title}<Icon icon="fa6-solid:chevron-right" class="transition text-[0.75rem] translate-x-1 my-auto text-[var(--primary)]"></Icon>
            </div>
            <div class="transition text-sm text-50">
                {#each excerptParts(item.excerpt) as part}{#if part.marked}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}
            </div>
        </a>
    {/each}
</div>

<style>
  @media (max-width:1023px) {
    .mobile-query { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.4rem; align-items:center; }
    #search-bar-inside { height:44px; }
    #search-bar-inside input { font-size:16px; }
    .search-cancel { min-width:44px; min-height:44px; color:var(--btn-content); }
    #search-panel { max-height:min(var(--search-space,100dvh),calc(100dvh - 5.5rem)) !important; overscroll-behavior:contain; }
    .search-chip, .search-clear { min-height:44px; }
  }
  input:focus {
    outline: 0;
  }

  .search-aux {
    padding: 0.75rem 0.75rem 0.25rem;
  }
  .search-aux-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.75rem;
    opacity: 0.5;
    margin-bottom: 0.5rem;
  }
  .search-clear {
    border: none;
    background: none;
    font: inherit;
    cursor: pointer;
    color: inherit;
    opacity: 0.8;
  }
  .search-clear:hover { color: var(--primary); opacity: 1; }

  .search-history {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .search-chip {
    padding: 0.25rem 0.6rem;
    border-radius: 9999px;
    border: none;
    cursor: pointer;
    font-size: 0.8rem;
    background: var(--btn-regular-bg);
    color: var(--btn-content);
    transition: background 0.2s ease;
  }
  .search-chip:hover { background: var(--btn-regular-bg-hover); }

  .search-empty {
    padding: 1rem 0.9rem;
  }
  .search-empty-title {
    font-size: 0.9rem;
    font-weight: 600;
    color: rgba(0, 0, 0, 0.75);
    margin-bottom: 0.25rem;
  }
  :global(.dark) .search-empty-title { color: rgba(255, 255, 255, 0.78); }
  .search-empty-hint {
    font-size: 0.8rem;
    opacity: 0.55;
  }

  @media (prefers-reduced-motion: reduce) {
    .search-chip { transition: none; }
  }
  .search-panel.float-panel-closed { display:none; }
  .search-panel {
    max-height: calc(100vh - 100px);
    overflow-y: auto;
  }
</style>
