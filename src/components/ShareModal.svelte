<script lang="ts">
import QRCode from "qrcode";
import { onMount } from "svelte";
import Modal from "./Modal.svelte";

export let show = false;
export let title: string;
export let published: Date;
export let words: number;
export let minutes: number;

let url = "", qr = "", feedback = "";
let input: HTMLInputElement;

async function prepare(link: string) {
    feedback = "";
    qr = "";
    try { qr = await QRCode.toDataURL(link, { width:240, margin:4 }); }
    catch { /* The link remains available if the QR code cannot be drawn. */ }
}
onMount(() => { url = location.href.split("#")[0]; });
$: if (show && url) prepare(url);

async function copy() {
    try {
        await navigator.clipboard.writeText(url);
        feedback = "链接已复制";
    } catch {
        input.focus(); input.select();
        feedback = "链接已选中，可手动复制";
    }
}
</script>

{#if show}
    <Modal title="分享文章" closeLabel="关闭分享" dismiss={() => show = false}>
        <div class="share-ticket">
            <div>
                <time>{new Date(published).toLocaleDateString("zh-CN")}</time>
                <h3>{title}</h3>
                <p>{words} 字 · 约 {minutes} 分钟</p>
            </div>
            {#if qr}<figure><img src={qr} width="120" height="120" alt="文章二维码" /><figcaption>扫码阅读</figcaption></figure>{/if}
        </div>
        <div class="link-row">
            <input bind:this={input} aria-label="文章链接" value={url} readonly />
            <button type="button" on:click={copy}>复制链接</button>
        </div>
        <p class="status" role="status">{feedback}</p>
    </Modal>
{/if}

<style>
    .share-ticket { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:1rem; align-items:center; padding:.5rem 0 1.15rem; border-bottom:1px dashed var(--surface-edge);}
    time, .share-ticket p, figcaption {font-size:.85rem; color:var(--text-secondary);}
    h3 {font:600 clamp(1.35rem,3vw,2rem)/1.4 var(--font-display); margin:.45rem 0;}
    figure {text-align:center;} img {width:clamp(5.5rem,20vw,8.25rem); height:auto; border-radius:.35rem;}
    .link-row {display:flex; gap:.5rem; margin-top:1rem;}
    input {min-width:0; flex:1; border:1px solid var(--surface-edge); border-radius:.5rem; padding:0 .65rem; font-size:16px;}
    button {min-height:44px; flex:none; padding:.5rem .85rem; border-radius:.5rem; color:var(--btn-content); background:var(--btn-regular-bg);}
    .status:not(:empty) { margin-top:.6rem; color:var(--btn-content); }
</style>
