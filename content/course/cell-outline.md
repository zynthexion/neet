# Cell chapter: course outline (draft, reshaped)

Reshaped 21 Dec 2026 so it does not follow JEET AI's Cell chapter (four 35-minute sessions
named Cell / Prokaryotic / Eukaryotic / Prokaryotic vs Eukaryotic, then a 20-minute test).
The built demo lesson (`/lesson/cell`) is separate and unchanged.

Source: `content/cell.txt` only. Every key point is in it; nothing is added. Key points are in
our own words. `[Lnn]` is the line of `cell.txt` the point comes from. Everything is
`reviewed: false` until a person checks the science.

## The idea: one job at a time, with every kind of cell side by side

The two kinds of cell are set up early, in part 4. After that, each part follows one job in
the cell (borders, delivery, clean-up, power, protein making, movement, control) and shows the
bacterial version beside the plant and animal one. The comparison runs through the whole
chapter, and the Smartboard keeps two diagrams side by side.

- **Parts:** 12, each 8-12 minutes of narration, about 120 minutes in all. Slides are about 70 s each (about 150 words), 106 slides in all.
- **Each part ends with:**
  - **Check:** one question from a new bank, written by us.
  - **Quick-fire round:** 2-3 timed NEET-pattern single-answer MCQs (about 2 minutes) instead of a separate chapter test. Not labelled KEAM: KEAM has no Biology paper.
  - The source's exercises [L107+] only guide topics; they are never copied.
- **Raise Hand moment:** a planned point where students usually get confused. The answer must be in cell.txt, and it goes into the rehearsed doubts.
- **Smartboard:** the diagram parts lit on that slide (`diagram #id`). The diagrams are in `public/diagrams/`.

Slide kinds: **Teach** (new facts), **Think** (a pause question, no new facts), **Recap**.

| # | Part | Minutes | Slides | cell.txt sections |
| --- | --- | --- | --- | --- |
| 1 | Why every living thing is made of cells | 9 | 8 | What is a cell [L9-13] |
| 2 | Three scientists, one big idea | 10 | 9 | Cell theory [L15-21] |
| 3 | Peek inside: an onion peel and a cheek cell | 10 | 9 | Overview [L23-25] |
| 4 | Nucleus or no nucleus: the two big kinds of cells | 9 | 8 | Overview [L25], Prokaryotic cells [L27-29], Eukaryotic cells [L39-41] |
| 5 | Borders: membranes, walls and the bacterial coat | 11 | 10 | Cell envelope [L31-33], Cell membrane [L43-45], Cell wall [L47-49] |
| 6 | The delivery team: ER and Golgi | 10 | 9 | Endomembrane system [L51-53], ER [L55-57], Golgi [L59-61] |
| 7 | Clean-up crew and storage tanks: lysosomes and vacuoles | 8 | 7 | Lysosomes [L63-65], Vacuoles [L67-69], inclusion bodies [L37] |
| 8 | Power stations and food factories: mitochondria and plastids | 11 | 10 | Mitochondria [L71-73], Plastids [L75-77], Summary [L105] |
| 9 | Protein makers in every cell: ribosomes | 9 | 8 | Ribosomes and inclusion bodies [L35-37], Ribosomes [L79-81] |
| 10 | Holding shape and moving | 10 | 9 | Cytoskeleton [L83-85], Cilia and flagella [L87-89], Centrosome [L91-93], bacterial flagella [L33] |
| 11 | The control room: nucleus, and the tiny microbodies | 12 | 10 | Nucleus [L95-97], Microbodies [L99-101] |
| 12 | Build a cell from memory | 11 | 9 | Summary [L103-105], unit intro [L3], Ramachandran [L7] |
| | **Total** | **120** | **106** | |

---

## Part 1: Why every living thing is made of cells (9 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Think | A stone and a sparrow | What does a living thing have that a stone lacks? [L9] |
| 2 | Teach | The answer is the cell | Every living organism has cells; the cell is the basic unit of life [L9] |
| 3 | Teach | One cell or many | Unicellular: one cell. Multicellular: many cells, like us [L9] |
| 4 | Teach | One cell can do it all | A unicellular organism lives independently and does every essential life function [L13] |
| 5 | Teach | Why half a cell won't do | Less than a complete cell cannot live on its own: the cell is the unit of structure and function [L13] |
| 6 | Teach | The first live cell | Leeuwenhoek first saw and described a live cell [L13] |
| 7 | Teach | Sharper eyes | Robert Brown found the nucleus; the electron microscope showed fine detail [L13] |
| 8 | Recap | What we know so far | Cell = smallest unit that can live; one or many cells |

- **Raise Hand:** "Why can't part of a cell live on its own?" [L13]
- **Smartboard:** none; a hand-drawn "one cell / many cells" mark only.
- **Check:** unit of structure and function.

## Part 2: Three scientists, one big idea (10 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Schleiden and plants | 1838, German botanist: plants are made of different kinds of cells forming tissues [L17] |
| 2 | Teach | Schwann and animals | 1839, German zoologist: animal cells have a thin outer layer, today's plasma membrane [L17] |
| 3 | Teach | Schwann on walls | From plant tissues: the cell wall is unique to plant cells [L17] |
| 4 | Teach | Schwann's big guess | Animals and plants are made of cells and products of cells [L17] |
| 5 | Teach | The missing piece | Schleiden and Schwann's cell theory did not say how new cells form [L17] |
| 6 | Teach | Virchow's answer | 1855: cells divide; new cells come from pre-existing cells, "Omnis cellula-e cellula" [L17] |
| 7 | Teach | Cell theory now | (1) All living things are made of cells and their products. (2) All cells come from pre-existing cells [L19-21] |
| 8 | Recap | A timeline | Leeuwenhoek, Brown 1831, Schleiden 1838, Schwann 1839, Virchow 1855 |
| 9 | Think | Which statement is Virchow's? | Recall only |

- **Raise Hand:** "Schwann said walls are only in plants, so do animal cells have nothing outside?" (They have the plasma membrane [L17].)
- **Smartboard:** `plant-cell #cell-wall` beside `animal-cell #plasma-membrane`.
- **Check:** the two statements of cell theory.

## Part 3: Peek inside: an onion peel and a cheek cell (10 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Onion peel | Cell wall is the outer boundary; cell membrane just inside it [L25] |
| 2 | Teach | Cheek cell | An outer membrane is the boundary [L25] |
| 3 | Teach | The nucleus | Dense, membrane-bound; chromosomes inside carry DNA [L25] |
| 4 | Teach | Cytoplasm | Semi-fluid matrix; main arena of cell activity; keeps the cell living [L25] |
| 5 | Teach | Rooms with walls | Eukaryotes have ER, Golgi, lysosomes, mitochondria, microbodies, vacuoles [L25] |
| 6 | Teach | Parts without membranes | Ribosomes in all cells; centrosome in animal cells helps division [L25] |
| 7 | Teach | Tiny and huge | Mycoplasma smallest (G1); bacteria 3-5 μm; ostrich egg largest single cell; RBC about 7.0 μm; nerve cells among the longest [L25] |
| 8 | Teach | Shapes follow jobs | Disc, polygon, column, cube, thread, irregular; shape can depend on function [L25] |
| 9 | Recap | What every cell has | Membrane, cytoplasm, ribosomes, genetic material |

- **Raise Hand:** "Is the cell wall the same as the cell membrane?" [L25]
- **Smartboard:** `plant-cell #cell-wall #plasma-membrane #nucleus`, `animal-cell #cytoplasm #ribosomes #centrosome`.
- **Check:** which boundary the onion cell has that the cheek cell lacks.

## Part 4: Nucleus or no nucleus: the two big kinds of cells (9 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | The big divide | Membrane-bound nucleus: eukaryotic. None: prokaryotic [L25] |
| 2 | Teach | Who has no nucleus | Bacteria, blue-green algae, mycoplasma, PPLO [L29] |
| 3 | Teach | Who has one | All protists, plants, animals, fungi [L41] |
| 4 | Teach | Small, fast, many shapes | Prokaryotes usually smaller, multiply faster; bacillus, coccus, vibrio, spirillum; same basic organisation [L29] |
| 5 | Teach | DNA without a room | Naked genetic material: single circular chromosome, no nuclear membrane [L29] |
| 6 | Teach | Plasmids | Small circular DNA outside the genome; traits like antibiotic resistance; used to track transformation [L29] |
| 7 | Teach | A cell with rooms | Eukaryotes: membrane-bound organelles, nuclear envelope, cytoskeleton; prokaryotes have only ribosomes [L29, L41] |
| 8 | Teach | Plant or animal | Plants: wall, plastids, big central vacuole. Animals: centrioles [L41] |

- **Raise Hand:** "No nucleus, so no DNA?" (No: naked circular DNA [L29].)
- **Smartboard:** `bacterial-cell #genomic-dna #plasmids` beside `animal-cell #nucleus`.
- **Check:** where a bacterium keeps its DNA.

## Part 5: Borders: membranes, walls and the bacterial coat (11 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | What a membrane is made of | 1950s electron microscope, RBC studies: lipids and proteins; phospholipid bilayer, heads out, tails in; cholesterol [L45] |
| 2 | Teach | Proteins in the membrane | Ratio varies (RBC about 52% protein, 40% lipid); peripheral and integral [L45] |
| 3 | Teach | A fluid mosaic | Singer and Nicolson 1972; proteins move sideways; fluidity needed for growth, secretion, endocytosis, division [L45] |
| 4 | Teach | Getting in and out | Diffusion and osmosis need no energy; carriers for polar molecules; active transport uses ATP, e.g. Na+/K+ pump [L45] |
| 5 | Teach | Plant and fungal walls | Non-living, rigid; shape, protection, interaction; algae vs other plants' materials [L49] |
| 6 | Teach | Layers of a plant wall | Primary, secondary, middle lamella (calcium pectate); plasmodesmata link neighbours [L49] |
| 7 | Teach | The bacterial coat | Three layers: glycocalyx, wall, membrane; one protective unit [L33] |
| 8 | Teach | Slime layer or capsule | Loose sheath vs thick, tough capsule; Gram positive vs negative by stain [L33] |
| 9 | Teach | Mesosomes and chromatophores | Membrane infoldings: wall making, DNA copying, respiration, secretion; pigment-holding extensions in cyanobacteria [L33] |
| 10 | Recap | Three borders compared | Plant: wall + membrane. Animal: membrane. Bacterium: three-layer envelope (no wall in mycoplasma [L29]) |

- **Raise Hand:** "Slime layer or capsule: what's the difference?" [L33]
- **Smartboard:** `bacterial-cell #cell-envelope #glycocalyx #cell-wall #mesosome` beside `plant-cell #cell-wall #plasmodesmata`. Lipid bilayer close-up: not drawn yet.
- **Check:** what makes active transport different.

## Part 6: The delivery team: ER and Golgi (10 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Organelles that work as a team | ER, Golgi, lysosomes, vacuoles: the endomembrane system [L53] |
| 2 | Teach | Who is not on the team | Mitochondria, chloroplast, peroxisomes: work not coordinated with the others [L53] |
| 3 | Teach | The ER network | Tiny tubes; luminal and extra-luminal spaces [L57] |
| 4 | Teach | Rough ER | Ribosomes on it; common in protein-making, secreting cells; joins the outer nuclear membrane [L57] |
| 5 | Teach | Smooth ER | Makes lipids; steroid hormones in animal cells [L57] |
| 6 | Teach | Meet the Golgi | Camillo Golgi, 1898; stacked flat cisternae, 0.5-1.0 μm [L61] |
| 7 | Teach | Two faces | Convex cis (forming) face, concave trans (maturing) face [L61] |
| 8 | Teach | Pack and ship | ER vesicles join cis, move to trans; proteins modified, packed, secreted; glycoproteins and glycolipids made [L61] |
| 9 | Recap | Follow one protein | Rough ER → vesicle → cis Golgi → trans Golgi → out |

- **Raise Hand:** "Rough vs smooth ER: which makes what?" [L57]
- **Smartboard:** `animal-cell #rough-er #rough-er-ribosomes #smooth-er #golgi-apparatus #golgi-cisternae #golgi-vesicles`. Golgi close-up: not drawn yet.
- **Check:** which ER makes steroid hormones.

## Part 7: Clean-up crew and storage tanks: lysosomes and vacuoles (8 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Lysosomes are packed by the Golgi | Membrane-bound vesicles from the Golgi [L65] |
| 2 | Teach | A bag of enzymes | Hydrolases (lipases, proteases, carbohydrases), best at acidic pH; digest carbohydrates, proteins, lipids, nucleic acids [L65] |
| 3 | Teach | The vacuole | Membrane-bound space with water, sap, waste [L69] |
| 4 | Teach | The tonoplast | The vacuole's single membrane; pumps ions in against the gradient [L69] |
| 5 | Teach | Up to 90% of a plant cell | Large central vacuole in plants [L69] |
| 6 | Teach | Special vacuoles | Contractile vacuole in Amoeba (osmoregulation, excretion); food vacuoles in protists [L69] |
| 7 | Teach | How bacteria store | Inclusion bodies (phosphate, cyanophycean, glycogen granules); gas vacuoles in some photosynthetic bacteria [L37] |

- **Raise Hand:** "Vacuole vs tonoplast: what's the difference?" The tonoplast is the vacuole's single membrane, and it moves ions in against the concentration gradient [L69].
- **Smartboard:** `animal-cell #lysosomes` beside `plant-cell #vacuole #tonoplast`, then `bacterial-cell #inclusion-bodies`.
- **Check:** what the tonoplast does.

## Part 8: Power stations and food factories: mitochondria and plastids (11 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Hard to see | Mitochondria are visible only when stained; number depends on activity [L73] |
| 2 | Teach | Shape and size | Sausage or cylinder, about 0.5 μm wide, 1.0-4.1 μm long [L73] |
| 3 | Teach | Two membranes, many folds | Outer and inner compartments; matrix; cristae add surface area [L73] |
| 4 | Teach | The powerhouse | Aerobic respiration makes ATP [L73] |
| 5 | Teach | Their own kit | Matrix has circular DNA, some RNA, 70S ribosomes; divide by fission [L73] |
| 6 | Teach | Plastids and their colours | All plant cells and euglenoids (G2); chloroplasts, chromoplasts (carotene, xanthophylls), leucoplasts [L77] |
| 7 | Teach | Storage plastids | Amyloplasts (starch, potato), elaioplasts (oils, fats), aleuroplasts (proteins) [L77] |
| 8 | Teach | Chloroplasts: where and how many | Leaf mesophyll; 5-10 μm by 2-4 μm; 1 in Chlamydomonas, 20-40 per mesophyll cell [L77] |
| 9 | Teach | Inside a chloroplast | Double membrane, stroma, thylakoids in grana, stroma lamellae; chlorophyll in thylakoids; circular DNA and 70S ribosomes [L77] |
| 10 | Teach | Light and dark jobs | Grana: light reactions; stroma: dark reactions (G6, summary only) [L105] |

- **Raise Hand:** "Do mitochondria have their own DNA and ribosomes?" (Yes: circular DNA and 70S ribosomes [L73].)
- **Smartboard:** `animal-cell #mitochondria` beside `plant-cell #chloroplasts #grana-1 #grana-2 #grana-3`. Cut-open views: not drawn yet.
- **Check:** where cristae are.

## Part 9: Protein makers in every cell: ribosomes (9 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Found by Palade | George Palade saw them first, 1953; RNA and protein, no membrane [L81] |
| 2 | Teach | In every cell | Prokaryotes and eukaryotes alike [L25] |
| 3 | Teach | Where bacteria keep them | Attached to the plasma membrane; about 15 nm by 20 nm [L37] |
| 4 | Teach | Two pieces | 70S = 50S + 30S (prokaryotes); 80S = 60S + 40S (eukaryotic cytoplasm) [L37, L81] |
| 5 | Teach | What S means | Svedberg unit: sedimentation coefficient, an indirect measure of density and size [L81] |
| 6 | Teach | Polysomes | Several ribosomes on one mRNA translate it into protein [L37] |
| 7 | Teach | Where eukaryotes keep them | Cytoplasm, rough ER, outer nuclear membrane, inside mitochondria and chloroplasts (70S there) [L25, L73, L77] |
| 8 | Recap | One job everywhere | Ribosomes make protein in every cell |

- **Raise Hand:** "What does the S in 70S mean?" [L81]
- **Smartboard:** `ribosome #ribosome-70s #ribosome-80s` beside `bacterial-cell #ribosomes`.
- **Check:** subunits of the 80S ribosome.

## Part 10: Holding shape and moving (10 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | The cell's skeleton | Microtubules, microfilaments, intermediate filaments; support, movement, shape [L85] |
| 2 | Teach | Cilia and flagella | Hair-like outgrowths; cilia beat like oars; flagella are longer [L89] |
| 3 | Teach | Inside: 9+2 | Axoneme: 9 outer doublets, 2 central; radial spokes and linkers; membrane-covered [L89] |
| 4 | Teach | Where they grow from | Basal bodies (centriole-like) [L89] |
| 5 | Teach | Centrosome and centrioles | Two centrioles at right angles; cartwheel of nine tubulin triplets, hub and spokes [L93] |
| 6 | Teach | What centrioles do | Form basal bodies, and the spindle in animal cell division [L93] |
| 7 | Teach | The bacterial flagellum | Filament, hook, basal body, from the cell wall; number and arrangement vary [L33] |
| 8 | Teach | Pili and fimbriae | Pili: long protein tubes, not for moving. Fimbriae: bristles that attach to rocks or host tissue [L33] |
| 9 | Recap | Two flagella, two designs | Bacterial vs eukaryotic: structurally different [L33, L89] |

- **Raise Hand:** "Bacterial vs eukaryotic flagellum: same thing?" [L33, L89]
- **Smartboard:** `bacterial-cell #flagellum #flagellum-filament #flagellum-hook #flagellum-basal-body #pili #fimbriae` beside `animal-cell #centrosome #centrioles`. 9+2 and cartwheel: not drawn yet.
- **Check:** the 9+2 arrangement.

## Part 11: The control room: nucleus, and the tiny microbodies (12 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Teach | Named and stained | Brown described the nucleus (1831); Flemming named chromatin [L97] |
| 2 | Teach | The resting nucleus | Chromatin, nuclear matrix, one or more nucleoli [L97] |
| 3 | Teach | A double envelope | Two membranes, 10-50 nm perinuclear space; outer one joins ER and has ribosomes [L97] |
| 4 | Teach | Pores | Where membranes fuse; RNA and protein pass both ways [L97] |
| 5 | Think | Cells with no nucleus | Mammal RBCs, sieve tubes: are they living? (source asks, no answer; G4) [L97] |
| 6 | Teach | Nucleolus | No membrane; rRNA made here; bigger in protein-making cells [L97] |
| 7 | Teach | Chromatin into chromosomes | DNA, histones, non-histone proteins, RNA; about 2 m of DNA in 46 chromosomes [L97] |
| 8 | Teach | The centromere | Primary constriction, two chromatids, kinetochores; satellites on some [L97] |
| 9 | Teach | Four chromosome shapes | Metacentric, sub-metacentric, acrocentric, telocentric [L97] |
| 10 | Teach | Microbodies | Tiny membrane-bound vesicles with enzymes in plant and animal cells (all the source says; G3) [L101] |

- **Raise Hand:** "Chromatin or chromosome: when is which?" (Chromatin in the resting nucleus, seen as chromosomes during division [L97].)
- **Smartboard:** `animal-cell #nucleus #nuclear-envelope #nuclear-pores #chromatin #nucleolus #microbodies`. Chromosome types: not drawn yet.
- **Check:** where rRNA is made.

## Part 12: Build a cell from memory (11 min)

| # | Kind | Title | Key points |
|---|---|---|---|
| 1 | Think | Draw a bacterium | Recall, part by part, outside in |
| 2 | Think | Draw an animal cell | Recall |
| 3 | Think | Turn it into a plant cell | Add wall, plastids, central vacuole; remove centrioles [L41] |
| 4 | Recap | Only in prokaryotes | Mesosomes, plasmids, inclusion bodies, three-layer envelope |
| 5 | Recap | Only in eukaryotes | Nucleus, membrane-bound organelles, 80S in cytoplasm |
| 6 | Recap | In every cell | Membrane, cytoplasm, ribosomes, DNA; cell theory holds for all |
| 7 | Teach | Life explained by molecules | Reductionist biology: physics and chemistry explain life at the molecular level [L3] |
| 8 | Teach | A scientist from near Kochi | G.N. Ramachandran, born 1922; collagen triple helix (1954); the Ramachandran plot [L7] (optional) |
| 9 | Recap | One line for the chapter | The cell is the structural and functional unit of life [L105] |

- **Raise Hand:** "Which parts do only plants have?" [L41]
- **Smartboard:** all three cells; each part lights up as the student names it.
- **Check:** a short "spot the odd part" question.

---

## How cell.txt maps to the parts

| cell.txt section | Lines | Part |
| --- | --- | --- |
| Unit intro (reductionist biology) | L3 | 12 |
| Ramachandran profile | L7 | 12 (optional) |
| What is a cell | L9-13 | 1 |
| Cell theory | L15-21 | 2 |
| Overview of cell | L23-25 | 3, 4 |
| Prokaryotic cells | L27-29 | 4 |
| Cell envelope and its modifications | L31-33 | 5, 10 (flagella, pili, fimbriae) |
| Ribosomes and inclusion bodies | L35-37 | 9, 7 (inclusions) |
| Eukaryotic cells | L39-41 | 4 |
| Cell membrane | L43-45 | 5 |
| Cell wall | L47-49 | 5 |
| Endomembrane system, ER, Golgi | L51-61 | 6 |
| Lysosomes, vacuoles | L63-69 | 7 |
| Mitochondria | L71-73 | 8 |
| Plastids | L75-77 | 8 |
| Ribosomes | L79-81 | 9 |
| Cytoskeleton, cilia and flagella, centrosome | L83-93 | 10 |
| Nucleus | L95-97 | 11 |
| Microbodies | L99-101 | 11 |
| Summary | L103-105 | 8 (grana/stroma), 12 |
| Exercises | L107-end | Topics only, for checks and quick-fire rounds; never copied |


## Diagrams (`public/diagrams/`, reviewed: false)

Every part has its own `id` for annotation cues. Repeated parts are grouped (`#mitochondria`,
`#ribosomes`, `#chloroplasts`); labels are `#label-<id>`. Rebuild with
`python3 scripts/build-diagrams.py public/diagrams`. Every id named above exists in these files.

| Diagram | Course parts | Current demo lesson |
| --- | --- | --- |
| `animal-cell.svg` | 2, 3, 4, 6, 7, 8, 10, 11, 12 | cell-2, cell-4, cell-7 |
| `plant-cell.svg` | 2, 3, 5, 7, 8, 12 | cell-7 |
| `bacterial-cell.svg` | 4, 5, 7, 9, 10, 12 | cell-2 |
| `ribosome.svg` | 9 | cell-6 |

Not drawn yet (needed by parts 5, 6, 8, 10, 11): lipid bilayer, Golgi close-up, mitochondrion
and chloroplast cut open, 9+2 axoneme, centriole cartwheel, chromosome types.

## Gaps and problems in the source

- **G1. Mycoplasma size.** The source says 0.3 mm. Elsewhere it gives bacteria as 3 to 5 μm
  and calls Mycoplasma the smallest, so 0.3 mm (300 μm) contradicts it. Likely a misprint
  for μm. With "source only" I can't fix it myself: your call.
- **G2. Plastids.** The body says "all plant cells and euglenoides"; the summary says "plant
  cells only". I follow the body.
- **G3. Microbodies.** One sentence: no types, no jobs. Peroxisomes are named only as "not
  endomembrane". So the microbodies slide in part 11 is thin, and the source never says peroxisomes are microbodies.
- **G4. Questions it never answers.** "Are cells without a nucleus living?" and "Which organisms have
  more than one nucleus?" The slides can ask them, but can't answer them.
- **G5. No "why".** No explanation of why mitochondria and chloroplasts resemble prokaryotes;
  no difference between Gram positive and Gram negative walls beyond the stain; no separate
  jobs for microtubules, microfilaments and intermediate filaments.
- **G6. Facts only in the summary.** Grana for light reactions, stroma for dark reactions;
  ER makes lipoproteins and glycogen; the nucleus controls the organelles and heredity. They are in
  cell.txt, so allowed, but they appear without any explanation.
- **G7. No figures.** cell.txt refers to Figures 8.1 to 8.13 but contains none. We draw our own
  diagrams from the text (CLAUDE.md: redraw all diagrams).

