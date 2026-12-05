<script lang="ts">
import { onMount } from "svelte";

export let title: string;
export let dismiss: () => void;
export let closeLabel = "关闭";
export let width = "36rem";
export let initialFocus = "";
let dialog: HTMLDialogElement;

function cycleTab(event: KeyboardEvent) {
    if (event.key !== "Tab") return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'
    )).filter(item => item.getClientRects().length && !item.closest("[inert]"));
    const first = items[0], last = items[items.length-1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
    }
}

onMount(() => {
    const opener = document.activeElement;
    dialog.showModal();
    if (initialFocus) dialog.querySelector<HTMLElement>(initialFocus)?.focus({preventScroll:true});
    document.addEventListener("swup:visit:start", dismiss);
    return () => {
        document.removeEventListener("swup:visit:start", dismiss);
        dialog?.close();
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
});
</script>

<dialog bind:this={dialog} class="site-dialog" aria-label={title} style={`--sheet-width:${width}`}
    on:keydown={cycleTab} on:cancel|preventDefault={dismiss} on:click|self={dismiss}>
    <div class="sheet">
        <header><h2>{title}</h2><button type="button" on:click={dismiss} aria-label={closeLabel}>{closeLabel}</button></header>
        <div class="sheet-body"><slot /></div>
    </div>
</dialog>

<style>
    .site-dialog { position:fixed; inset:0; width:100%; max-width:none; height:100%; height:100dvh; max-height:none; margin:0; padding:1rem; border:0; color:inherit; background:transparent; }
    .site-dialog[open] { display:grid; place-items:center; }
    .site-dialog::backdrop { background:#101b2c88; }
    :global(html:has(dialog.site-dialog[open])) {overflow:hidden;}
    .sheet {display:flex; flex-direction:column; min-width:0; min-height:0; width:min(100%,var(--sheet-width)); max-height:100%; overflow:hidden; border:1px solid var(--surface-edge); border-radius:var(--radius-large); background:var(--card-bg); box-shadow:0 1rem 4rem #0d1c323f; }
    header { flex:none; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.5rem 1.25rem; background:var(--cover-ink); color:var(--cover-text); border-bottom:3px solid transparent; border-image:var(--airmail-edge) 1; }
    h2 {font:600 1.4rem/1.35 var(--font-display); overflow-wrap:anywhere;}
    header button {flex:none; min-width:44px; min-height:44px; padding-inline:.45rem; color:inherit; font-size:.9rem; border-radius:.55rem;}
    header button:hover {background:#ffffff20;}
    header button:focus-visible {outline-color:white;}
    .sheet-body {min-height:0; overflow:auto; overscroll-behavior:contain; padding:1.15rem 1.25rem; overflow-wrap:anywhere;}
    @media(max-width:600px) {
        .site-dialog {padding:max(.5rem,env(safe-area-inset-top)) 0 0;}
        .site-dialog[open] {place-items:end center;}
        .sheet {width:100%; border-radius:1rem 1rem 0 0;}
        .sheet-body {padding-bottom:max(1.25rem,env(safe-area-inset-bottom));}
    }
</style>
