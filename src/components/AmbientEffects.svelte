<script lang="ts">
import { onMount } from "svelte";
import ConfettiEffect from "./ConfettiEffect.svelte";
import ParticlesBackground from "./ParticlesBackground.svelte";
import ShootingStars from "./ShootingStars.svelte";

let animate = false;
onMount(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { animate = !motion.matches && !document.hidden; };
    update();
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
        motion.removeEventListener("change", update);
        document.removeEventListener("visibilitychange", update);
    };
});
</script>

{#if animate}
    <ParticlesBackground />
    <ShootingStars />
    <ConfettiEffect />
{/if}
