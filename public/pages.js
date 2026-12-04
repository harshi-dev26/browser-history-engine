// All addresses point to local content. A null address represents an empty tab.
const tube = "videotube.demo";
const search = "search.demo";
const wiki = "wiki.demo";
const pages = new Map();

function add(
  address,
  title,
  theme,
  section,
  description,
  links,
  paragraphs = [],
) {
  pages.set(address, { title, theme, section, description, links, paragraphs });
}

add(
  null,
  "New tab",
  "start",
  "Shortcuts",
  "Choose a site or enter an address above.",
  [tube, search, wiki],
);
add(
  tube,
  "VideoTube",
  "screen",
  "Channels",
  "Three independent channels on food, code and travel.",
  [tube + "/cooking", tube + "/coding", tube + "/travel"],
);

function channel(slug, title, theme, description, videos) {
  const address = tube + "/" + slug;
  add(
    address,
    title,
    theme,
    "VideoTube / Channel",
    description,
    videos.map((video) => address + "/" + video.slug),
  );
  for (const video of videos) {
    add(
      address + "/" + video.slug,
      video.title,
      theme,
      "VideoTube / " + title,
      video.summary,
      [address, tube],
      video.notes,
    );
  }
}

channel(
  "cooking",
  "The Cooking Table",
  "cooking",
  "Small kitchen experiments, one pan at a time.",
  [
    {
      slug: "pan-bread",
      title: "Bread without an oven",
      summary: "A skillet, a lid and six small rounds of dough.",
      notes: [
        "At the counter, Mira rolls the dough just thin enough to fit two rounds in the pan.",
        "She lifts the lid when the first bubbles appear. The last shot compares the spotted underside with the soft centre.",
      ],
    },
    {
      slug: "tomato-test",
      title: "One tomato, two sauces",
      summary: "A side-by-side tasting with the very same ingredients.",
      notes: [
        "Half the tomatoes go straight into a bowl with salt. The rest simmer while the pasta cooks.",
        "At the tasting table, the raw sauce keeps its bright bite. The cooked one clings to every twist of pasta.",
      ],
    },
  ],
);
channel(
  "coding",
  "Small Programs",
  "coding",
  "Short walkthroughs of the ideas behind everyday software.",
  [
    {
      slug: "undo",
      title: "Building an undo button",
      summary: "A drawing pad remembers its last three strokes.",
      notes: [
        "Dev draws a circle, a line and a star. Each finished stroke goes onto a stack.",
        "With each press of Undo, the top stroke comes off. The star disappears first, then the line.",
      ],
    },
    {
      slug: "wraparound",
      title: "From the last tab to the first",
      summary: "A paper model of a three-tab switcher.",
      notes: [
        "Three index cards stand in for tabs. A counter starts at zero and advances once for each click.",
        "On the third click, the counter wraps to zero. Moving backwards from zero brings the last card into view.",
      ],
    },
  ],
);
channel(
  "travel",
  "Field Notes",
  "travel",
  "Walks and observations from an imaginary coast.",
  [
    {
      slug: "salt-quay",
      title: "A morning at Salt Quay",
      summary: "A walking route from the ferry slip to the old market.",
      notes: [
        "The walk starts beside the blue ferry shed. At low tide, boats sit level with the lowest stone steps.",
        "Past the net loft, a lane opens onto the market. The final frame catches the harbour clock at nine.",
      ],
    },
    {
      slug: "ridge-line",
      title: "The ridge above Alder Bay",
      summary: "Following the footpath above a crescent of water.",
      notes: [
        "The trail turns inland at the white gate, then climbs through a patch of wind-bent pines.",
        "At the ridge marker, the camera pans from the sheltered bay to the rougher water beyond the point.",
      ],
    },
  ],
);

add(
  search,
  "Search Desk",
  "search",
  "Site directory",
  "Browse the local directory by topic.",
  [tube + "/cooking", tube + "/coding", tube + "/travel", wiki],
);
add(
  wiki,
  "Pocket Wiki",
  "wiki",
  "Field guide",
  "Short entries on the places and ideas in this collection.",
  [wiki + "/salt-quay", wiki + "/stacks"],
);
add(
  wiki + "/salt-quay",
  "Salt Quay",
  "wiki",
  "Pocket Wiki / Places",
  "A tidal harbour on the fictional Alder coast.",
  [tube + "/travel/salt-quay", wiki],
  [
    "The harbour has two landmarks: a covered ferry slip and a square market clock. Both appear in the Field Notes walk.",
  ],
);
add(
  wiki + "/stacks",
  "Stacks",
  "wiki",
  "Pocket Wiki / Computing",
  "A collection where the last item added is the first removed.",
  [tube + "/coding/undo", wiki],
  [
    "A drawing app can push each new stroke onto a stack. Pressing Undo pops the most recent stroke.",
  ],
);

export function pageFor(address) {
  return (
    pages.get(address) ?? {
      title: address,
      theme: "generic",
      section: "Demo page",
      description: "",
      links: [],
      paragraphs: [],
    }
  );
}
