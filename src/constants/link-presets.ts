import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { LinkPreset, type NavBarLink } from "@/types/config";

export const LinkPresets: { [key in LinkPreset]: NavBarLink } = {
	[LinkPreset.Home]: {
		name: i18n(I18nKey.home),
		url: "/",
        icon: "material-symbols:home-outline-rounded",
	},
	[LinkPreset.About]: {
		name: i18n(I18nKey.about),
		url: "/about/",
        icon: "material-symbols:person-outline-rounded",
        group: "community",
	},
	[LinkPreset.Works]: {
		name: "作品集",
		url: "/works/",
        icon: "material-symbols:folder-open-outline-rounded",
		children: [
			{ name: "文章归档", url: "/works/posts/" },
			{ name: "谱曲", url: "/works/scores/" },
		],
	},
	[LinkPreset.Other]: {
		name: "展板",
		url: "/dashboard/",
        icon: "material-symbols:dashboard-outline-rounded",
	},
	[LinkPreset.friend]: {
		name: "友链与外站",
        group: "community",
        icon: "material-symbols:link-rounded",
		url: "/friends/",
	},
};
