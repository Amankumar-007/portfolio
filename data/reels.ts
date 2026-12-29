/** Edited reels and films. Files live in /public/reels as <id>.mp4, <id>.jpg and <id>-preview.mp4. */
export interface Reel {
  id: string;
  title: string;
  client: string;
  kind: string;
  /** seconds */
  duration: number;
  wide?: boolean;
  /** What happens in it: used as alt text and in search results */
  about: string;
  src: string;
  poster: string;
  preview: string;
}

type Entry = Omit<Reel, "src" | "poster" | "preview"> & Partial<Pick<Reel, "src" | "poster" | "preview">>;

const entries: Entry[] = [
  // Shown three to a row: one wide and two vertical, with the wide one changing place
  { id: "showreel", title: "Showreel", client: "Aman Kumar", kind: "Showreel", duration: 41, wide: true, about: "Everything Aman builds, designs and animates, in 41 seconds.", src: "/reel/reel-1080.mp4", poster: "/reel/poster.jpg", preview: "/reel/preview.mp4" },
  { id: "build", title: "Build", client: "Twofloww", kind: "Brand reel", duration: 22, about: "One word, build, held still while posters, portraits and websites flash behind it." },
  { id: "red-door", title: "The Red Door", client: "Twofloww", kind: "Illustrated story", duration: 60, about: "A hand-drawn story about a street of a hundred grey doors and the one painted red." },

  { id: "say-less", title: "Say Less", client: "Twofloww", kind: "Kinetic type", duration: 19, about: "A swinging character knocks one question into the next: logo, site, app, reels." },
  { id: "good-hands", title: "In Good Hands", client: "Twofloww", kind: "Brand reel", duration: 30, about: "Hands swap a slow, dated website for one that customers enjoy." },
  { id: "letter-o", title: "The Letter O", client: "Twofloww", kind: "Animated short", duration: 99, wide: true, about: "The letter O quits its sentence and goes looking for somewhere it belongs." },

  { id: "awasdhara", title: "Now Build Yours", client: "Awas Dhara", kind: "Real estate ad", duration: 55, about: "An isometric tour from paying rent to owning a plot." },
  { id: "anything", title: "It Can Be Anything", client: "Twofloww", kind: "Brand film", duration: 30, wide: true, about: "A single dot becomes a website, an app and a brand." },
  { id: "one-like", title: "Need a Logo?", client: "Twofloww", kind: "Comedy ad", duration: 32, about: "Homemade logos, a website from 2009 and a boosted post with zero likes." },

  { id: "tomatoai", title: "Stay Fresh", client: "TomatoAI", kind: "Launch film", duration: 64, wide: true, about: "The launch film for TomatoAI: from 33 open tabs to one place for AI tools." },
  { id: "automation", title: "Working Until Midnight", client: "Twofloww", kind: "Character animation", duration: 55, about: "A tired founder answers messages by hand while a competitor's automation works overnight." },
  { id: "instagram", title: "Zero Posts to Real Brand", client: "Twofloww", kind: "UI animation", duration: 25, about: "An empty Instagram profile gets designed, post by post, into a real brand." },

  { id: "shows-up", title: "Right Where It Should", client: "Twofloww", kind: "Product ad", duration: 33, about: "A cafe goes from page two of search to first place." },
  { id: "two-flow", title: "Yes, Two W's", client: "Twofloww", kind: "Studio intro", duration: 35, about: "A quick introduction to the brand, web, app and ads team behind Twofloww." },
  { id: "awasdhara-wide", title: "Now Build Yours: The Film", client: "Awas Dhara", kind: "Real estate film", duration: 55, wide: true, about: "The widescreen cut of the Awas Dhara film: an isometric tour from paying rent to owning a plot." },

  { id: "brij-home", title: "Brij Home Residency", client: "Awas Dhara", kind: "Real estate ad", duration: 10, about: "A ten second isometric ad for a gated plot community near Vrindavan." },
  { id: "twofloww-promo", title: "Everything Online", client: "Twofloww", kind: "Promo", duration: 24, wide: true, about: "Websites, apps, social and search from one team." },
];

export const reels: Reel[] = entries.map((r) => ({
  src: `/reels/${r.id}.mp4`,
  poster: `/reels/${r.id}.jpg`,
  preview: `/reels/${r.id}-preview.mp4`,
  ...r,
}));

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
