<script lang="ts">
import { onMount } from "svelte";

let now: Date | undefined;
onMount(() => {
    now = new Date();
    const timer = setInterval(() => { now = new Date(); }, 60000);
    return () => clearInterval(timer);
});

function periods(date: Date) {
    const y = date.getFullYear(), m = date.getMonth(), d = date.getDate();
    const monday = d - (date.getDay() + 6) % 7;
    const rows: [string, string, Date, Date][] = [
        ["今日", `${date.getHours()} 时`, new Date(y,m,d), new Date(y,m,d+1)],
        ["本周", new Intl.DateTimeFormat("zh-CN",{weekday:"long"}).format(date), new Date(y,m,monday), new Date(y,m,monday+7)],
        ["本月", `${d} 日`, new Date(y,m,1), new Date(y,m+1,1)],
        ["今年", `${m+1} 月`, new Date(y,0,1), new Date(y+1,0,1)],
    ];
    return rows.map(([label,value,start,end]) => ({
        label, value, percent: Math.floor((date.getTime()-start.getTime()) / (end.getTime()-start.getTime()) * 100),
    }));
}
</script>

{#if now}
    <dl class="time-rows">
        {#each periods(now) as row}
            <div class="time-row">
                <dt>{row.label}</dt><dd>{row.value}</dd><dd class="percent">{row.percent}%</dd>
                <div class="track" aria-hidden="true"><span style={`width:${row.percent}%`}></span></div>
            </div>
        {/each}
    </dl>
{/if}

<style>
    .time-rows {display:grid; gap:.85rem; padding:.3rem .1rem;}
    .time-row {display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:.28rem .6rem; align-items:baseline; font-size:.88rem; font-variant-numeric:tabular-nums;}
    dt {font-weight:650;} dd {color:var(--text-secondary);} .percent {color:var(--btn-content);}
    .track {grid-column:1/-1; height:.3rem; border-radius:1rem; overflow:hidden; background:var(--btn-regular-bg);}
    .track span {display:block; height:100%; border-radius:inherit; background:var(--btn-content);}
</style>
