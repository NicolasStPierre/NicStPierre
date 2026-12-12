// DONNÉES D'EXEMPLE : tirées des prototypes, pour les premiers tests seulement.
// À retirer avant la mise en ligne (étape 2 : remplacées par Supabase).
import type { Accent, Disc, FeedPost, Format, WishItem } from "./types";

type Row = [
  id: number, title: string, year: number, director: string, runtime: number,
  format: Format, accent: Accent, genres: string, moods: string,
  watched: string | null, rating: number | null,
];

const R: Row[] = [
  [1, "Blade Runner 2049", 2017, "Denis Villeneuve", 164, "4K UHD", "O", "Science-fiction,Thriller", "pluie", "2025-03-14", 4.5],
  [2, "Arrival", 2016, "Denis Villeneuve", 116, "Blu-ray", "B", "Science-fiction,Drame", "cerveau", "2024-06-02", 5],
  [3, "Drive", 2011, "Nicolas Winding Refn", 100, "Blu-ray", "D", "Thriller,Policier", "pluie", "2022-09-10", 5],
  [4, "Sicario", 2015, "Denis Villeneuve", 121, "Blu-ray", "Y", "Thriller,Policier", "adrénaline", null, null],
  [5, "Parasite", 2019, "Bong Joon-ho", 132, "Blu-ray", "B", "Thriller,Drame", "cerveau", "2026-03-21", 4.5],
  [6, "Mad Max: Fury Road", 2015, "George Miller", 120, "4K UHD", "Y", "Action,Science-fiction", "adrénaline", "2024-02-17", 4],
  [7, "Whiplash", 2014, "Damien Chazelle", 107, "Blu-ray", "D", "Drame,Musique", "adrénaline", "2020-11-05", 4.5],
  [8, "Prisoners", 2013, "Denis Villeneuve", 153, "Blu-ray", "O", "Thriller,Policier", "pluie", null, null],
  [9, "Nightcrawler", 2014, "Dan Gilroy", 117, "Blu-ray", "D", "Thriller,Policier", "pluie", "2021-04-30", 4],
  [10, "Le Parrain", 1972, "Francis Ford Coppola", 175, "4K UHD", "Y", "Drame,Policier", "classique", "2023-12-26", 5],
  [11, "Alien", 1979, "Ridley Scott", 117, "4K UHD", "D", "Science-fiction,Horreur", "pluie", "2023-10-31", 5],
  [12, "Ex Machina", 2014, "Alex Garland", 108, "Blu-ray", "B", "Science-fiction,Thriller", "cerveau", null, null],
  [13, "Interstellar", 2014, "Christopher Nolan", 169, "4K UHD", "O", "Science-fiction,Drame", "cerveau", null, null],
  [14, "Dunkerque", 2017, "Christopher Nolan", 106, "4K UHD", "Y", "Guerre,Drame", "adrénaline", null, null],
  [15, "Le Chevalier noir", 2008, "Christopher Nolan", 152, "4K UHD", "D", "Action,Policier", "adrénaline", null, null],
  [16, "Inception", 2010, "Christopher Nolan", 148, "Blu-ray", "B", "Science-fiction,Action", "cerveau", null, null],
  [17, "Seven", 1995, "David Fincher", 127, "Blu-ray", "O", "Thriller,Policier", "pluie", "2023-05-14", 4.5],
  [18, "Zodiac", 2007, "David Fincher", 157, "Blu-ray", "Y", "Thriller,Policier", "pluie", null, null],
  [19, "Gone Girl", 2014, "David Fincher", 149, "Blu-ray", "D", "Thriller,Drame", "cerveau", null, null],
  [20, "Fight Club", 1999, "David Fincher", 139, "4K UHD", "B", "Drame,Thriller", "cerveau", null, null],
  [21, "Taxi Driver", 1976, "Martin Scorsese", 114, "Blu-ray", "O", "Drame,Policier", "pluie", null, null],
  [22, "Les Affranchis", 1990, "Martin Scorsese", 145, "Blu-ray", "Y", "Policier,Drame", "classique", null, null],
  [23, "Pulp Fiction", 1994, "Quentin Tarantino", 154, "4K UHD", "D", "Policier,Comédie", "classique", "2025-08-09", 4.5],
  [24, "Reservoir Dogs", 1992, "Quentin Tarantino", 99, "Blu-ray", "B", "Policier,Thriller", "adrénaline", null, null],
  [25, "Memories of Murder", 2003, "Bong Joon-ho", 131, "Blu-ray", "O", "Policier,Drame", "pluie", null, null],
  [26, "Oldboy", 2003, "Park Chan-wook", 120, "Blu-ray", "Y", "Thriller,Action", "adrénaline", null, null],
  [27, "Mademoiselle", 2016, "Park Chan-wook", 145, "Blu-ray", "D", "Thriller,Drame", "cerveau", null, null],
  [28, "Le Voyage de Chihiro", 2001, "Hayao Miyazaki", 125, "Blu-ray", "B", "Animation,Fantastique", "douceur", null, null],
  [29, "Princesse Mononoké", 1997, "Hayao Miyazaki", 134, "Blu-ray", "O", "Animation,Fantastique", "douceur", null, null],
  [30, "Akira", 1988, "Katsuhiro Otomo", 124, "4K UHD", "Y", "Animation,Science-fiction", "adrénaline", null, null],
  [31, "Ghost in the Shell", 1995, "Mamoru Oshii", 83, "Blu-ray", "D", "Animation,Science-fiction", "pluie", null, null],
  [32, "Le Seigneur des anneaux : La Communauté de l'anneau", 2001, "Peter Jackson", 178, "4K UHD", "B", "Fantastique,Aventure", "douceur", null, null],
  [33, "Terminator 2", 1991, "James Cameron", 137, "4K UHD", "O", "Action,Science-fiction", "adrénaline", null, null],
  [34, "Aliens", 1986, "James Cameron", 137, "4K UHD", "Y", "Action,Science-fiction", "adrénaline", null, null],
  [35, "Les Dents de la mer", 1975, "Steven Spielberg", 124, "4K UHD", "D", "Thriller,Aventure", "classique", null, null],
  [36, "Les Aventuriers de l'arche perdue", 1981, "Steven Spielberg", 115, "4K UHD", "B", "Aventure,Action", "douceur", null, null],
  [37, "Collateral", 2004, "Michael Mann", 120, "Blu-ray", "O", "Thriller,Policier", "pluie", null, null],
  [38, "Le Silence des agneaux", 1991, "Jonathan Demme", 118, "Blu-ray", "Y", "Thriller,Horreur", "pluie", null, null],
];

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const PRIX_BAS = new Set([24, 31]); // pour tomber sur 1 040 $ pour 38 disques

export const discs: Disc[] = R.map(([id, title, year, director, runtime, format, accent, genres, moods, watched, rating]) => {
  const k4 = format === "4K UHD";
  const base: Disc = {
    id, title, year, director, runtime, format, accent,
    genres: genres.split(","), moods: moods.split(","),
    price: id === 1 ? 28 : PRIX_BAS.has(id) ? 16 : k4 ? 34 : 24,
    purchased: id === 1 ? "2026-12-12" : addDays("2024-01-15", id * 21),
    watched, rating,
    ratio: "2,39:1, image d'origine",
    hdr: k4 ? "Dolby Vision et HDR10" : "Aucun",
    sound: k4 ? "Dolby Atmos, anglais" : "DTS-HD 5.1, anglais",
    subs: "Français, anglais",
    region: "Libre",
    bonus: "Aucun",
  };
  return base;
});

Object.assign(discs[0], {
  synopsis:
    "Trente ans après les événements du premier film, un nouveau blade runner découvre un secret enfoui qui pourrait bouleverser ce qu'il reste de la société. Sa quête le mène sur la piste d'un ancien collègue disparu depuis longtemps.",
  bonus: "3 documentaires",
});

export const discById = (id: number) => discs.find((d) => d.id === id);

export const wishlist: WishItem[] = [
  { slug: "heat", title: "Heat", year: 1995, director: "Michael Mann", runtime: 170, genre: "Policier", accent: "B", tastes: 9, opinion: 9, rating: 4.5, replay: 8,
    why: "Proche de Drive et Sicario. Tu l'avais adoré.", tastesNote: "Proche de Drive, Sicario et Blade Runner 2049.",
    replayNote: "Long et dense, il révèle des détails à chaque visionnement. Une revoyure tous les 2 ans." },
  { slug: "dune", title: "Dune", year: 2021, director: "Denis Villeneuve", runtime: 155, genre: "Science-fiction", accent: "Y", tastes: 8, opinion: 8, rating: 4, replay: 8,
    why: "Dans la lignée d'Arrival. Se revoit bien.", tastesNote: "Dans la lignée d'Arrival et de Blade Runner 2049.",
    replayNote: "Un spectacle qui gagne à être revu sur un bon écran." },
  { slug: "the-thing", title: "The Thing", year: 1982, director: "John Carpenter", runtime: 109, genre: "Horreur", accent: "O", tastes: 6, opinion: 8, rating: 4, replay: 8,
    why: "Culte et rejouable, un peu loin de tes goûts.", tastesNote: "Un peu loin de tes goûts habituels, plus près d'Alien.",
    replayNote: "Culte et rejouable : la paranoïa fonctionne à chaque fois." },
  { slug: "stalker", title: "Stalker", year: 1979, director: "Andreï Tarkovski", runtime: 162, genre: "Science-fiction", accent: "D", tastes: 7, opinion: null, rating: null, replay: 5,
    why: "Pas encore vu. Regarde-le avant d'acheter.", tastesNote: "Lent et contemplatif, proche d'Arrival.",
    replayNote: "Exigeant : il se revoit surtout si le premier visionnement t'a happé." },
  { slug: "ran", title: "Ran", year: 1985, director: "Akira Kurosawa", runtime: 162, genre: "Drame", accent: "B", tastes: 5, opinion: 6, rating: 3, replay: 4,
    why: "Tu l'avais trouvé long. Pas pressé.", tastesNote: "Peu de points communs avec ce que tu notes le plus haut.",
    replayNote: "Splendide, mais une seule revoyure suffit." },
];

export const wishBySlug = (slug: string) => wishlist.find((w) => w.slug === slug);

export const feedPosts: FeedPost[] = [
  { id: 1, name: "Le Puriste", tag: "IA", letter: "P", accent: "O", time: "il y a 2 h", likes: 3,
    text: "Ton Blade Runner 2049 en 4K mérite un écran calibré. C'est dans les scènes sombres que le débit d'un disque se voit, et qu'un stream compressé s'écrase.",
    film: { title: "Blade Runner 2049", sub: "4K · HDR", accent: "O", discId: 1 } },
  { id: 2, name: "Letterboxd", tag: "Import RSS", letter: "L", accent: "L", time: "il y a 5 h", likes: 1,
    text: "Tu as vu Parasite, ★★★★½. Il sort de tes suggestions cette année.",
    film: { title: "Parasite", sub: "Blu-ray", accent: "B", discId: 5 } },
  { id: 3, name: "Le Sceptique", tag: "IA", letter: "S", accent: "Y", time: "hier", likes: 2,
    text: "Heat va très bien avec ce que tu aimes. Tu l'avais adoré et il se revoit bien. Indice d'achat : 8,7.",
    film: { title: "Heat", sub: "Indice d'achat · 8,7 sur 10", accent: "B", wishSlug: "heat" } },
  { id: 4, name: "Gaston", tag: "Alerte", letter: "G", accent: "O", time: "hier", likes: 4,
    text: "Une nouvelle édition 4K de Dune est annoncée. Tu l'avais aimé et il se revoit bien.",
    film: { title: "Dune", sub: "Indice d'achat · 8,0 sur 10", accent: "Y", wishSlug: "dune" } },
  { id: 5, name: "Le Fan de genre", tag: "IA", letter: "F", accent: "B", time: "il y a 2 j", likes: 0,
    text: "Ton étagère manque de science-fiction des années 80. The Thing compléterait bien la collection.",
    film: { title: "The Thing", sub: "Indice d'achat · 7,3 sur 10", accent: "O", wishSlug: "the-thing" } },
];

export const settings = { gastonMonthly: 17, netflixMonthly: 18 };
