<script lang="ts">
import { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "@constants/constants";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import Icon, { type IconifyIcon } from "@iconify/svelte";
import {
	applyThemeToDocument,
	getStoredTheme,
	setTheme,
} from "@utils/setting-utils";
import { onMount, tick } from "svelte";
import type { LIGHT_DARK_MODE } from "@/types/config";



let { icons }: { icons: Record<LIGHT_DARK_MODE, IconifyIcon> } = $props();

const seq: LIGHT_DARK_MODE[] = [LIGHT_MODE, DARK_MODE, AUTO_MODE];
let mode: LIGHT_DARK_MODE = $state(AUTO_MODE);

onMount(() => {
	mode = getStoredTheme();
	const darkModePreference = window.matchMedia("(prefers-color-scheme: dark)");
	const changeThemeWhenSchemeChanged: Parameters<
		typeof darkModePreference.addEventListener<"change">
	>[1] = (_e) => {
		applyThemeToDocument(mode);
	};
	darkModePreference.addEventListener("change", changeThemeWhenSchemeChanged);
	return () => {
		darkModePreference.removeEventListener(
			"change",
			changeThemeWhenSchemeChanged,
		);
	};
});

function switchScheme(newMode: LIGHT_DARK_MODE) {
	mode = newMode;
	setTheme(newMode);
    hidePanel();
}

function toggleScheme() {
	let i = 0;
	for (; i < seq.length; i++) {
		if (seq[i] === mode) {
			break;
		}
	}
	switchScheme(seq[(i + 1) % seq.length]);
}

let panelOpen = $state(false);
function showPanel() { panelOpen = matchMedia("(min-width:1024px)").matches; }
function hidePanel() { panelOpen = false; }
function onPanelKey(event: KeyboardEvent) {
    if (event.key === "Escape" && panelOpen) {
        hidePanel();
        document.getElementById("scheme-switch")?.focus();
        return;
    }
    if (!["ArrowDown","ArrowUp"].includes(event.key) || !matchMedia("(min-width:1024px)").matches) return;
    event.preventDefault();
    showPanel();
    const options = Array.from(document.querySelectorAll<HTMLButtonElement>("#light-dark-panel button"));
    const idx = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = idx < 0 ? (event.key === "ArrowDown" ? 0 : options.length - 1)
        : (idx + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    tick().then(() => options[next]?.focus());
}
</script>

<!-- z-50 make the panel higher than other float panels -->
<div class="relative z-50" role="group" aria-label="外观" on:mouseleave={event => {if (!event.currentTarget.contains(document.activeElement)) hidePanel();}}
    on:focusout={event => {if (!event.currentTarget.contains(event.relatedTarget as Node)) hidePanel();}} on:keydown={onPanelKey}>
    <button aria-label="切换明暗主题" title="切换明暗主题" aria-controls="light-dark-panel" aria-expanded={panelOpen} class="relative btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90" id="scheme-switch" on:click={toggleScheme} on:mouseenter={showPanel}>
        <div class="absolute" class:opacity-0={mode !== LIGHT_MODE}>
            <Icon icon={icons.light} class="text-[1.25rem]"></Icon>
        </div>
        <div class="absolute" class:opacity-0={mode !== DARK_MODE}>
            <Icon icon={icons.dark} class="text-[1.25rem]"></Icon>
        </div>
        <div class="absolute" class:opacity-0={mode !== AUTO_MODE}>
            <Icon icon={icons.auto} class="text-[1.25rem]"></Icon>
        </div>
    </button>

    <div id="light-dark-panel" inert={!panelOpen} class:float-panel-closed={!panelOpen} class="hidden lg:block absolute top-11 -right-2 pt-5" >
        <div class="card-base float-panel p-2">
            <button class="flex transition whitespace-nowrap items-center justify-start! w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
                    aria-pressed={mode === LIGHT_MODE} class:current-theme-btn={mode === LIGHT_MODE}
                    on:click={() => switchScheme(LIGHT_MODE)}
            >
                <Icon icon={icons.light} class="text-[1.25rem] mr-3"></Icon>
                {i18n(I18nKey.lightMode)}
            </button>
            <button class="flex transition whitespace-nowrap items-center justify-start! w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
                    aria-pressed={mode === DARK_MODE} class:current-theme-btn={mode === DARK_MODE}
                    on:click={() => switchScheme(DARK_MODE)}
            >
                <Icon icon={icons.dark} class="text-[1.25rem] mr-3"></Icon>
                {i18n(I18nKey.darkMode)}
            </button>
            <button class="flex transition whitespace-nowrap items-center justify-start! w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95"
                    aria-pressed={mode === AUTO_MODE} class:current-theme-btn={mode === AUTO_MODE}
                    on:click={() => switchScheme(AUTO_MODE)}
            >
                <Icon icon={icons.auto} class="text-[1.25rem] mr-3"></Icon>
                {i18n(I18nKey.systemMode)}
            </button>
        </div>
    </div>
</div>
