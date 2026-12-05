<script lang="ts">
import { i18n } from "@i18n/translation";
import { onMount } from "svelte";

import I18nKey from "../i18n/i18nKey";
import { getPostUrlBySlug, url } from "../utils/url-utils";



export let tags: string[];
export let categories: string[];
export let sortedPosts: Post[] = [];

let uncategorized = false;
onMount(() => {
    const params = new URLSearchParams(location.search);
    if (params.has("tag")) tags = params.getAll("tag");
    if (params.has("category")) categories = params.getAll("category");
    uncategorized = Boolean(params.get("uncategorized"));
});

interface Post {
	slug: string;
	data: {
		title: string;
		tags: string[];
		category?: string;
		published: Date;
	};
}

interface Group {
	year: number;
	posts: Post[];
}

let groups: Group[];
$: groups = groupPosts(sortedPosts, tags, categories, uncategorized);

function formatDate(date: Date) {
	const month = (date.getMonth() + 1).toString().padStart(2, "0");
	const day = date.getDate().toString().padStart(2, "0");
	return `${month}-${day}`;
}

function formatTag(tagList: string[]) {
	return tagList.map((t) => `#${t}`).join(" ");
}

function groupPosts(posts: Post[], tags: string[], categories: string[], uncategorized: boolean): Group[] {
	let filteredPosts = posts;

	if (tags.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) =>
				Array.isArray(post.data.tags) &&
				post.data.tags.some((tag) => tags.includes(tag)),
		);
	}

	if (categories.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) => post.data.category && categories.includes(post.data.category),
		);
	}

	if (uncategorized) {
		filteredPosts = filteredPosts.filter((post) => !post.data.category);
	}

	const grouped = filteredPosts.reduce(
		(acc, post) => {
			const year = post.data.published.getFullYear();
			if (!acc[year]) {
				acc[year] = [];
			}
			acc[year].push(post);
			return acc;
		},
		{} as Record<number, Post[]>,
	);

	const groupedPostsArray = Object.keys(grouped).map((yearStr) => ({
		year: Number.parseInt(yearStr, 10),
		posts: grouped[Number.parseInt(yearStr, 10)],
	}));

	groupedPostsArray.sort((a, b) => b.year - a.year);

	return groupedPostsArray;
}
</script>

<div class="archive-panel card-base">
    {#each groups as group}
        <section class="archive-year">
            <header><h2>{group.year}</h2><span>{group.posts.length} {i18n(group.posts.length === 1 ? I18nKey.postCount : I18nKey.postsCount)}</span></header>
            <ul>
                {#each group.posts as post}
                    <li><a href={getPostUrlBySlug(post.slug)}>
                        <time datetime={post.data.published.toISOString()}>{formatDate(post.data.published)}</time>
                        <div>
                            <strong>{post.data.title}</strong>
                            {#if post.data.tags.length}<small>{formatTag(post.data.tags)}</small>{/if}
                        </div>
                        <span class="arrow" aria-hidden="true">↗</span>
                    </a></li>
                {/each}
            </ul>
        </section>
    {:else}
        <p class="archive-empty">这里暂时没有文章。{#if tags.length || categories.length || uncategorized}<a href={url("/works/posts/")}>查看全部文章</a>{/if}</p>
    {/each}
</div>
<style>
    .archive-panel { padding:clamp(1.1rem,3vw,2.2rem); }
    .archive-year + .archive-year {margin-top:2rem;}
    header {display:flex; align-items:baseline; justify-content:space-between; gap:.7rem; border-bottom:2px solid var(--btn-content); padding-bottom:.65rem;}
    h2 {font:600 clamp(1.7rem,3vw,2.35rem)/1 var(--font-display);}
    header span,small,time { color:var(--text-secondary);font-size:.85rem; }
    li + li {border-top:1px solid var(--line-divider);}
    li a {display:grid; grid-template-columns:3.5rem minmax(0,1fr) auto; gap:.8rem; align-items:baseline; padding:1rem .15rem;}
    strong {font-weight:650; overflow-wrap:anywhere;}
    small {display:block; margin-top:.3rem; overflow-wrap:anywhere;}
    time {font-variant-numeric:tabular-nums;}
    .arrow,.archive-empty a,li a:hover strong {color:var(--btn-content);}
    .archive-empty a {text-decoration:underline; margin-inline-start:.5rem;}
</style>
