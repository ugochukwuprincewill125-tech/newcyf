"""Every hardcoded image slot in the public website.

The admin Images tab lists these slots. An uploaded image replaces the default
file for one slot, without a code change or a deploy.
"""

IMAGE_SLOTS = [
    {
        "key": "landing_hero",
        "label": "Landing page hero image",
        "group": "Landing page",
        "description": "The big background photo at the top of the home page.",
        "default_url": "/images/hero_cyf_fellowship_1796881309648.jpg",
    },
    {
        "key": "landing_about",
        "label": "Landing page about section image",
        "group": "Landing page",
        "description": "The photo beside 'A generation anchored in faith, fellowship, and excellence.'",
        "default_url": "/images/about_cyf_community_1796881313058.jpg",
    },
    {
        "key": "about_page",
        "label": "About page image",
        "group": "About page",
        "description": "The main photo on the About CYF AVMCC page.",
        "default_url": "/images/about_cyf_community_1796881313058.jpg",
    },
    {
        "key": "chaplain_portrait",
        "label": "Chaplain portrait fallback",
        "group": "Chaplaincy",
        "description": "Shown on the home page and the chaplain page when no chaplain photo is set.",
        "default_url": "/images/chaplain_portrait_1796881309696.jpg",
    },
    {
        "key": "family_agape",
        "label": "Agape Family card image",
        "group": "Family cards",
        "description": "Photo for the Agape family card when the family has no banner.",
        "default_url": "/images/about_cyf_community_1796881313058.jpg",
    },
    {
        "key": "family_gods_favor",
        "label": "Lord's Favour Family card image",
        "group": "Family cards",
        "description": "Photo for the Lord's Favour family card when the family has no banner.",
        "default_url": "/images/family_worship_gathering_1796881311607.jpg",
    },
    {
        "key": "family_faith",
        "label": "Faith Family card image",
        "group": "Family cards",
        "description": "Photo for the Faith family card when the family has no banner.",
        "default_url": "/images/memories_retreat_fellowship_1796881310986.jpg",
    },
    {
        "key": "family_jesus",
        "label": "Triumphant Family card image",
        "group": "Family cards",
        "description": "Photo for the Triumphant family card when the family has no banner.",
        "default_url": "/images/hero_cyf_fellowship_1796881309648.jpg",
    },
]

SLOTS_BY_KEY = {slot["key"]: slot for slot in IMAGE_SLOTS}
