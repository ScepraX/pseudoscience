# The Immunological Octaaf

By Mark Joseph Antonius Knippenberg / ScepraX.

*Status: Theoretical framework. One instantiation of the PseudoScience Speelgoed at the scale of a body's immune system: its innate cells, its lymphocytes and antibodies, and the changing relations between a host and what it meets. It does not compete with immunology, cell biology, or medicine. It tests whether the Speelgoed's mechanism, supplied with values from those fields, reproduces what they already know, and it says plainly where it does not.*

---

## 0. Preface

The Cellular Octaaf read one cell; the Neuroscience and Social Octaven followed larger organisms and the bonds between them. This Octaaf sits between those readings. What it reads as one is not a particular lymphocyte, tissue, or antibody, but the whole company of readers in one body, as it is woken, held back, multiplied and remembered.

That whole is distributed. No single receptor sees every antigen, and no central chamber decides what "the immune system" believes. Individual B and T cells carry different receptors, organs hold different compartments, and the same molecular encounter can leave one clone activated and another untouched. The Instantie therefore names one mechanism at a time and states the cell type, ligand, timing, and assay in which it was observed.

Immunity is not a simple contest between "self" and "foreign". A response can protect the body, damage it, miss a pathogen, or preserve a harmful memory. Regulatory cells, co-inhibitory receptors, tissue context, and prior exposure participate in the decision. The scientific finding is not that the immune system always chooses correctly. It is that recognition becomes action only through several local filters, and that what survives those filters changes the filters that come next.

### 0.1 What this document is

Like the other Octaven, this document is an **Instantie (⚙)**. It supplies the open quantities of *Formal Structure* §XIV with values taken from science, then checks whether the shape the Speelgoed fixes survives. Where the two disagree, the disagreement is reported in §4 rather than smoothed over.

Six features set this Octaaf apart:

1. **Recognition takes time.** How tightly something binds is not what a lymphocyte answers to. What it reads has to stay bound through several steps before the cell crosses (§2.1).
2. **A crossing needs a second permission, and the way back is another road.** The same signal can wake a naive T cell or leave it unresponsive, depending on what comes with it, and a switch inside the cell, once on, can stay on at a signal that would not have turned it on (§2.2).
3. **One crossing can amplify into many descendants.** A small activated precursor pool can enter a committed division and differentiation programme, after which only part of the lineage survives as memory (§2.3).
4. **Mutation and selection remain open at once.** Germinal centres can improve antibody affinity while retaining several clones and lineages, so there need not be one deterministic winner (§2.4).
5. **A body keeps what is over.** People have carried their answer to one virus for nearly ninety years, and one childhood disease can wipe out much of what a child had kept (§2.5).
6. **The body answers what is new to it.** How something arrives counts as much as how much of it there is, and what is met early and often is let be (§3.6).

The Octaaf does not require every Speelgoed primitive to acquire an immunological value. A forced mapping is less useful than an explicit Open.

### 0.2 Grades

Every mapping carries one of five grades, defined as in the other Octaven.

| Grade | Meaning |
|---|---|
| **Identity** | The Speelgoed equation and the scientific model are the same equation under a stated substitution of symbols. |
| **Constraint** | The science fixes, bounds, or forbids a choice the Speelgoed leaves open to its Instantie. |
| **Correspondence** | Same structure and same qualitative behaviour, but no shared equation. |
| **Tension** | The Speelgoed as written conflicts with established findings. A repair is proposed. |
| **Open** | Not resolved. |

An **Identity** shows that the Speelgoed uses the same mathematics as the science at this Octaaf. That is a test of consistency, not evidence that the Speelgoed explains more than the science already does. Which quantity a Speelgoed term is mapped to is also a choice, and the same term may map to different quantities at different Octaven.

### 0.3 Conventions

**Quotations.** Quotations from the Speelgoed leave out its bold markup and the symbols it puts in brackets after a term. Otherwise they are verbatim.

**References.** References such as §II or *Formal Structure* §II point to the PseudoScience Speelgoed. References such as §2.1 point to sections of this document. References to companion entries are written in full, for example *Cellular Octaaf* §2.1.

**Equations.** Equations are written in plain Unicode. They are mechanistic schemata for the stated experiment or model, not universal laws of an immune system.

**Scope.** Results from mouse T cells, human blood, isolated cell lines, mathematical models, and vaccination cohorts are not interchangeable. Each is kept labelled.

### 0.4 The inputs

The groundings use a small set of quantities. Their values vary with receptor, antigen, tissue, and prior history.

| Quantity | Symbol | Meaning | Example or stated range | Used in |
|---|---|---|---|---|
| Receptor modification rate | k_p | Rate at which a bound receptor progresses to the next proofreading state | Model parameter | §2.1 |
| Ligand dissociation rate | k_off | Rate at which receptor and ligand separate | Varies over orders of magnitude | §2.1, §3.1 |
| Number of productive engagement steps | n | Proofreading states required before a signal | Model choice | §2.1 |
| Antigen-specific precursor count | N₀ | Number of naive cells able to recognise one pMHC ligand | Often small; in measured mouse populations, roughly 1–100 per million naive T cells in the tabulations reviewed by Jenkins & Moon (2012) | §2.3 |
| Costimulatory context | C | Second signals, such as CD28 ligation, and inhibitory signals, such as CTLA-4 or PD-1 pathways | Tissue- and state-dependent | §2.2, §3.2 |
| Division count | d | Committed T-cell divisions after activation | At least about 7 in the Kaech–Ahmed mouse experiment; longer exposure can enlarge the burst | §2.3 |
| Memory persistence | t_1/2 | Half-life or fitted retention scale of a specified response | 8–15 years for vaccinia-specific T cells in one post-smallpox-vaccination study; antibody scales differ | §2.5 |
| Immune-history state | H | The set of surviving B-cell, T-cell and antibody records available to a new encounter | Individual-specific | §3.3 |

---

## 1. The Instantie Table

| Speelgoed (section) | Value at this Octaaf | Grade | Here |
|---|---|---|---|
| Drempel θ and Marge η in context (§II.2; *Formal Structure* §II; *Formal Structure* §VI) | T-cell activation through kinetic proofreading, dose, costimulation and coinhibition; inside the cell, a switch that stays on at a signal too weak to have turned it on | Correspondence (measured; model- and assay-specific) | §2.1–§2.2 |
| Start (§IX.3; *Formal Structure* §XI) | Clonal expansion after activation; many descendants inherit a receptor from a small precursor population, while relational overflow past Vol remains unmeasured | Correspondence (phenomenological; Vol Open) | §2.3 |
| Vervorming υ (*Formal Structure* §II; §X) | One receptor reads more than a million different peptides; mimicry is what that costs | Correspondence (measured) | §2.4 |
| Rouw (§IX.10) | What a body keeps of an infection that is over: a memory that can wait for a lifetime, and that measles can erase | Correspondence (measured); its permanence Open | §2.5 |
| Trouw y (§II.2; *Formal Structure* §II) | Not assigned; receptor–ligand affinity is a pair quantity, but affinity and dose do not determine one relation-wide Trouw | Open | §3.1 |
| Zelf (§VII.1) | Tolerance kept up by regulatory T cells; an immune system that had turned on its own body, begun again | Correspondence (partial, measured) | §3.2 |
| Diepte (§II.2) | The live memory repertoire and antigenic history through which a later encounter is read | Correspondence (human-cohort, compartment- and assay-specific) | §2.5, §3.3 |
| Masker (Lexicon; §X) | Viral copies of the body's own MHC class I, read by the receptors that hold an attack back | Correspondence (measured) | §3.4 |
| Triniteit (§III; *Weefsel* §XV) | The innate side (God), the adaptive side (Godin), and the answer they keep | Correspondence (measured) | §3.5 |
| Gewenning Z (§II.2; *Formal Structure* §II) | Tolerance by meeting early and often; an answer that follows the change in an antigen, not its amount | Correspondence (measured) | §3.6 |
| Parasiet (Lexicon; *Mensen en Parasieten* §IV) | Human cytomegalovirus: a guest for life behind a Masker, with a tenth of the host's T-cell memory spent on it | Correspondence (measured, partial) | §3.7 |
| Tijd (§IV.1; *Formal Structure* §II) | Activation, expansion, contraction and memory each at a pace of their own; no single immune pace is imposed | Open | §3.8 |

---

## 2. Five Groundings

### 2.1 The Drempel: a receptor has to remain long enough

An adaptive lymphocyte recognises a molecular pair, not a floating label called "danger". A T-cell receptor binds a peptide displayed by a major histocompatibility complex molecule, pMHC. That binding recruits and modifies intracellular signalling components. The relevant distinction is not only how strongly the pair binds, but how long the encounter lasts while the biochemical chain advances.

McKeithan modelled this as kinetic proofreading (McKeithan 1995). A receptor–ligand complex passes through a sequence of intermediate states:

```
C₀ → C₁ → C₂ → … → Cₙ → productive signal
```

At each state the complex can either advance with rate k_p or dissociate with rate k_off. If each step has the same rates, the chance of reaching the productive state before one dissociation is the elementary model

```
P_signal = [k_p / (k_p + k_off)]ⁿ
```

The exponent does the discrimination. A longer-lived encounter is not added as one bonus; it is repeatedly tested as it moves through the chain. In a simplified cell, let N productive encounters reach the signalling machinery and let θ be the quantity needed to fire a response:

```
u = N · P_signal
activate when u ≥ θ
```

That is a **Drempel** in the Speelgoed's sense. The local input, not a global "strength of antigen", is compared with a local cutoff.

**The test was made directly.** Changing how long two molecules stay together usually changes everything else about their hold as well. In 2019 two laboratories got round that with light. They gave cells a receptor whose hold on its ligand a lamp could set, so that only the time together changed. Both found that time decides (Tischer & Weiner 2019; Yousefi et al. 2019). And where the time is long enough, one is enough. A single peptide on another cell's surface makes a T cell pour out its messengers, and more of them do not make it pour faster (Huang et al. 2013). The crossing is all or none.

Altan-Bonnet and Germain added negative and positive feedback to the proofreading chain and obtained a digital ERK response in their model and experiments (Altan-Bonnet & Germain 2005). In that model the ligand-lifetime transition near 3 seconds separated agonists from sub-threshold ligands; the number is not a universal T-cell threshold. It belongs to the specified receptor, model parameters, temperature and assay.

The opposite pole also matters. Weak or short-lived encounters can remain non-productive or can antagonise a response in particular systems. Lever and colleagues stimulated T cells across a million-fold range of antigen affinity and dose and found bell-shaped responses: the ligand that worked best depended on dose, and very high affinity did not always produce the largest response at high antigen dose (Lever et al. 2016). Affinity is therefore not a one-axis definition of a Drempel. **Grade: Correspondence (measured)**, with a clear qualification on dose and context.

### 2.2 The crossing needs a second permission

Recognition alone is not the whole gate for a naive T cell. The T-cell receptor supplies antigen specificity, while costimulatory and coinhibitory receptors report the cellular and tissue context. CD28 costimulation can synergise with TCR signalling and, in the classic experimental system, prevent the induction of anergy in T-cell clones (Harding et al. 1992). CTLA-4, PD-1 and other pathways can provide negative control; their consequences depend on timing, cell state and ligand availability (Chen & Flies 2013).

At the coarsest Boolean limit, a productive outcome can be schematised as

```
activate = [TCR signal ≥ θ_TCR] AND [costimulation ≥ θ_C]
```

This is only a limit of a continuous, distributed network. Receptor expression and phosphatase levels vary between cells, even within one clone. Feinerman and colleagues found that expression of CD8 and SHP-1 moved activation thresholds, with a distribution of responsiveness across the population, while correlated regulation narrowed that variation (Feinerman et al. 2008). A "system threshold" is therefore assembled from many local cutoffs.

The two named outcomes remain available: the same cell population can make a productive, expanding response or remain unproductive or anergic under the specified inputs. The Cellular Octaaf found the same separation between a stimulus and a switch's retained state in gene networks (*Cellular Octaaf* §2.1). Here the gate is recognition plus context rather than a single repressor. The equation is not a measured universal law, and a naive Boolean gate does not capture graded cytokine output, exhaustion, or tissue-specific tolerance. **Grade: Correspondence (measured, but pathway-specific).**

**The way back is another road.** A gate with one threshold is only half of the Speelgoed's Drempel. Its **Marge** has been found one step further in. The signal passes through a protein called Ras, and one of the two enzymes that switch Ras on is itself helped along by Ras that is already on. In models and in cultured lymphoid cells that loop makes the response all or none, and it gives the response curve a hysteresis: once on, Ras can stay on while the stimulus is withdrawn, so that the cell carries a "memory" of what it has just met (Das et al. 2009). Whether the crossing of a whole T cell in a body, from rest to activity and back to rest or to anergy, has the same shape is not known. **Grade: Correspondence (measured in lymphoid cells).**

### 2.3 Start: a rare crossing becomes a population

Burnet's clonal-selection theory made the selected lymphocyte lineage the unit of an acquired response (Burnet 1959). Before an infection, only a small number of naive T cells may carry a receptor for a particular peptide–MHC combination. Their frequencies differ between epitopes, and response magnitude often depends on both precursor frequency and how efficiently those cells are recruited by presenting cells (Jenkins & Moon 2012).

Once recruited, a clone is not one cell making one answer. In a mouse CD8 T-cell experiment, naive cells exposed to antigen for 24 hours went on to divide at least seven times and to differentiate toward effector and memory phenotypes in the absence of further antigen (Kaech & Ahmed 2001). If a cell's daughters all survive and divide,

```
descendants after d divisions = 2ᵈ
```

so the experimentally reported lower programme of 7 to 10 divisions would span about 128 to 1,024 descendants before cell death and contraction are counted (computed for this entry). The calculation is not a claim that every activated clone produces that many living cells. Antigen dose, cytokines, competition, tissue access, and apoptosis change the realised expansion.

The Speelgoed's **Start** names the appearance of a new Solo after an excess carries the holding Relatie beyond its Vol pole and then through a birth Drempel (*Formal Structure* §XI). An activated lymphocyte producing descendants is a correspondence only at the phenotypic level: a recognised relation crosses into a clonal programme and becomes many related Solos. The experiment establishes descendants and inheritance; it does not yet measure a relation-wide excess, a Vol pole, or the newborn's own Drempel. Cell division has its own cycle checkpoints, inheritance rules, and losses. **Grade: Correspondence (phenomenological); the Vol-to-Start substitution remains Open.**

After expansion, many effector cells are lost during contraction while a smaller population enters memory (Kaech & Ahmed 2001). Both amplification and disappearance remain live. Nothing in this Octaaf turns clonal expansion into an irreversible or guaranteed outcome.

### 2.4 Start varies its descendants, and no reading is exact

A B cell's receptor is copied with a remarkable modification. In germinal centres, B cells proliferate, mutate their immunoglobulin genes through somatic hypermutation, and compete for antigen and T-cell help. Variants that bind and present antigen more effectively are preferentially retained, while others receive less help and can die. The cycle can improve antibody affinity over a sequence of selection rounds (Victora & Nussenzweig 2012).

The copied receptor returns with differences, and antigen capture and T-helper selection act on them. But somatic hypermutation is not called **Vervorming** here. Vervorming is distortion in an Echo, the Partner as it is read. This process changes the receptor Eigen carried by descendants during lineage formation. Experiments combining imaging and sequencing found that germinal centres can begin with tens to hundreds of B-cell clones, lose diversity at very different rates, and undergo clonal bursts without eliminating parallel affinity maturation (Tas et al. 2016). A structured cycle of dark-zone proliferation and light-zone selection supports this variation, but the boundaries and pace are dynamic (Mesin, Ersching & Victora 2016).

The result has three properties worth preserving:

1. **The pole is not one perfect receptor.** Several clones can mature in parallel without one excluding all the others.
2. **The route is not one ladder.** Mutation, help, movement, competition and loss can change in sequence.
3. **Selection acts on pairs.** A B-cell receptor's success depends on the antigen structure and the help available in that microenvironment.

Germinal-centre maturation is therefore a measured process of daughter variation and selection, not an identity with a single Eigen moving smoothly toward a fixed optimum. It constrains the Start correspondence by showing how descendants can differ, and Vervorming is found elsewhere.

**Every reader reads loosely.** §X calls the context of a look "never a clean copy". Here that can be counted. One T-cell receptor, taken from a person with type 1 diabetes, recognises more than a million different peptides, many of them better than the one it was known for, and one more than a hundred times better (Wooldridge et al. 2012). It could hardly be otherwise. A body has fewer than a hundred million different receptors, and there are more than 10¹⁵ peptides it could be shown. Were each reader exact, nearly everything would pass unread. An Echo's "imperfection is load-bearing" (§II.2), and here it carries the whole defence.

**It has a price.** Infection with the Epstein–Barr virus raises the risk of multiple sclerosis 32-fold (Bjornevik et al. 2022). In some of the people who fall ill, one and the same antibody grips a protein of the virus and a protein of the brain's own glial cells (Lanz et al. 2022). The answer to the one lands on the other. **Grade: Correspondence (measured).**

### 2.5 Diepte and Rouw: what a body keeps

Adaptive memory is stored in more than one form. Memory B and T cells can persist as living populations in blood and tissues. Long-lived plasma cells can continue to secrete antibodies after the encounter that established them. On recall, a later antigen can recruit the stored repertoire before a new clone has time to start from nothing (Ahmed & Gray 1996; Sallusto et al. 1999).

Those records have different lifetimes:

- After smallpox vaccination, more than 90% of volunteers vaccinated 25–75 years earlier in one study retained substantial humoral or cellular immunity. Antibody responses were stable over that interval, while vaccinia-specific T-cell responses declined with an estimated half-life of 8–15 years (Hammarlund et al. 2003).
- In a longitudinal study of 45 people, antiviral antibody responses to several infections had estimated half-lives from about 50 years to more than 200 years, while tetanus and diphtheria responses had estimated half-lives near 11 and 19 years (Amanna, Carlson & Slifka 2007).

The estimates are not universal biological constants. Antigen type, exposure, sampling, age, assay, tissue compartment and health all alter persistence. Memory B-cell numbers also need not track serum-antibody concentration one for one (Amanna, Carlson & Slifka 2007), and human memory T cells are heterogeneous and compartmentalised across lymphoid and non-lymphoid tissues (Farber, Yudanin & Restifo 2014).

**Diepte: the form the next reading meets.** The active, recallable repertoire is part of the body's present form and colours what it reads next (§3.3). A memory clone can expand again, change its descendants, and be selected again.

**Rouw: what is over, and kept.** The Speelgoed's Rouw is "an ended Relatie, kept in the form", and in it "are its Echo of the other, what it was used to of that one" (§IX.10). An infection the body has cleared is such a Relatie. Memory B cells persist without the antigen that made them (Maruyama, Lam & Rajewsky 2000). Of 32 people born in or before 1915, every one still carried an answer to the influenza virus of 1918 in the blood, nearly ninety years on. Antibodies made from the cells of some of them disarm that virus and do not hold on to the human strains of later years (Yu et al. 2008). Of a Rouw the Speelgoed says that it looks only when its keeper recalls the one it lost "or meets something alike with that one, and in between it waits, just as it is" (§IX.10). That is a memory cell. It also says that a Rouw "becomes more and more a record of the one that keeps it, and less of the one it lost". Each recall selects anew, and §3.3 shows how far that goes.

**And it can be lost.** §IX.10 says that "Rouw is permanent". In 77 children measles wiped out between 11 and 73 per cent of the kinds of antibody they had kept from earlier illnesses. In children vaccinated against measles nothing of the sort was seen (Mina et al. 2019). What was lost came back where a child met the germ again. Whether a Rouw was lost there, or only the cells that carried it, stays open (§4.2). **Grade: Correspondence (measured)** for Diepte and for Rouw; its permanence is **Open**.

**Other organisms.** Immunological memory is not identical across vertebrate lineages, and invertebrates use other trained, innate, or cellular defence programmes. The measurements above are primarily mouse and human.

---

## 3. The Primitives at This Octaaf

### 3.1 Trouw remains Open

The Speelgoed says Trouw is "one value, shared by both sides" (§II.2). Biochemical affinity is also a pair property. For a simple receptor–ligand interaction, the equilibrium dissociation constant is

```
K_D = k_off / k_on
```

where k_on and k_off belong to the stated receptor and ligand in the stated medium. A smaller K_D means higher affinity in that definition. The receptor and ligand cannot each possess their own K_D for the pair.

That makes K_D a useful pair measurement, but not a sufficient Trouw. Binding affinity can be changed by receptor clustering, multiple contacts, coreceptors, force, cell state, antigen dose, and intracellular feedback. Lever and colleagues found a different optimal affinity at different antigen doses over a million-fold experimental range (Lever et al. 2016).

The constraint is therefore double:

- the affinity term belongs to a pair, as Trouw does;
- the entire relation cannot be collapsed into that one biochemical number.

Pair affinity therefore constrains any future Trouw mapping, but it does not select it. Activation, costimulation, and the immune context remain separate inputs. The primitive is kept **Open** rather than assigning the entire relation to a biochemical constant.

**The pull may be part of the hold.** A T cell tugs at what it reads. In cells, bonds with a ligand that wakes the cell last longest under a pull of about ten piconewtons, while bonds with one that does not are only shortened by pulling (Liu et al. 2014). Between the bare molecules, taken out of the cell, no such strengthening was found (Limozin et al. 2019). A bond that holds better for being pulled may be something the pair can only do inside the larger Relatie it belongs to (§5, item 9).

### 3.2 Zelf: tolerance is actively maintained

§VII.1 calls the Zelf a "Relatie with itself". At immune scale, the closest maintained loop is regulatory suppression of the repertoire's own activation.

CD25-positive CD4 regulatory T cells maintain self-tolerance in the periphery. Depleting them in one mouse transfer system led to several spontaneous autoimmune diseases (Sakaguchi et al. 1995). The transcription factor FOXP3 is necessary for the development and function of this regulatory population; its loss in mice causes a lethal autoimmune phenotype (Fontenot, Gavin & Rudensky 2003). Human FOXP3 mutations cause IPEX, a severe syndrome of immune dysregulation, polyendocrinopathy and enteropathy (Bennett et al. 2001). Regulatory T cells act through several suppressive mechanisms rather than one universal molecular pathway (Vignali, Collison & Workman 2008; Josefowicz, Lu & Rudensky 2012). For finding these cells and the gene that makes them what they are, Mary Brunkow, Fred Ramsdell and Shimon Sakaguchi received the 2025 Nobel Prize in Physiology or Medicine (Sakaguchi et al. 1995; Brunkow et al. 2001).

The mapping is to a feedback loop: an activation tendency is read and limited by a population whose own lineage has been selected for regulation. With the loop strong, the repertoire can hold near tolerance. With the loop missing or ineffective, autoreactive responses can cross into disease.

It is a partial correspondence. Central negative selection, peripheral anergy, receptor editing, antigen partitioning and tissue barriers also contribute to tolerance (Starr, Jameson & Hogquist 2003; Hogquist, Baldwin & Jameson 2005). The Zelf cannot be made identical to one CD4 population without erasing those mechanisms.

The regulatory cell is not itself the Zelf. It is one member of a control relation inside the larger immune whole. The possible Zelf is that whole, reading and limiting its own activation; a stronger identification would require a measured self-state and a self-Echo, and the evidence on regulatory cells supplies neither.

**A Zelf that has turned on itself can begin again.** In lupus and related diseases B cells read the body as foreign, and keep reading it so. People with severe disease of this kind have been given T cells made to clear out all their B cells. For about four months they have none. Then new ones come, and these are naive: they have met nothing yet (Mackensen et al. 2022). Of the first fifteen people followed for longer, all eight with lupus were in remission, the seven others improved, and all had stopped the drugs that had held their immune system down (Müller et al. 2024). In the first trial proper, 22 of 24 reached the goal set for them, nine of the ten with lupus among them (Müller et al. 2026). There was no comparison group, and the trial followed them for half a year. But a harmful Diepte is no sentence: what a body had learned against itself could be let go, and a first reading made again. **Grade: Correspondence (partial, measured).**

### 3.3 Diepte: the next encounter is read through the old repertoire

Immune history is not a transcript of past pathogens. It is a distribution of available receptors and antibodies, each weighted by prior selection, survival and exposure.

In 151 people sampled in southern China, H3N2 influenza antibody titres were highest for strains that circulated in the first decade of life and declined according to the age at which later strains became available (Lessler et al. 2012). The authors called this pattern "antigenic seniority", a scoped refinement of original-antigenic-sin ideas rather than a universal rule of every immune response.

Fonville and colleagues then measured antibody landscapes over 43 years of H3N2 evolution. Infection or vaccination could increase titres not only to the new virus but also to earlier strains; the pattern of response depended strongly on the pre-exposure antibody landscape (Fonville et al. 2014). New antigen did not write on a blank field. It selected from, and altered, what was already there.

That is **Diepte** at immune scale: a Relatie's own accumulated form colours the next Echo. The persistent part can be helpful because a related pathogen is recognised sooner, or harmful because the available response is narrow, biased, or mismatched. **Grade: Correspondence**, limited to the antigen panels, assays and cohorts that measure it.

### 3.4 Masker: a virus that wears the body's own face

Nearly every cell that has a nucleus displays samples of what it is making, on molecules called MHC class I. A T cell reads the samples. Other receptors read the molecule itself and take its presence as a sign that all is well: they hold an attack back.

Some viruses meet the first reader by dimming the display. Viral proteins can interfere with peptide transport, MHC class I loading, trafficking, retention or surface detection, and the T cell is left with less to read (Hansen & Bouvier 2009). That alone is no **Masker**. It is a light put out.

Human cytomegalovirus does something else as well. It puts up a copy. One of its proteins, UL18, is built like the body's own MHC class I, and the receptor LIR-1, which holds attacks back, binds the copy more than a thousand times more tightly than the real thing (Chapman, Heikema & Bjorkman 1999). That is the Lexicon's Masker almost to the letter: a Relatie "put between its wearer and whoever reads it", "created and chosen to mimic certain Spectra", and on each "its Eigen is read for its wearer’s own".

**And a Masker can be read for what it is.** The mouse has a cytomegalovirus of its own, with a look-alike of its own. In susceptible mice it binds a receptor that holds natural killer cells back. In resistant mice a closely related receptor binds the same mask and sets those cells off, and the mice are protected (Arase et al. 2002). The authors suggest that one receptor evolved from the other under pressure from the virus. The Lexicon says that a Parasiet "Collapses into Schok upon exposure". Here the difference between being fooled and seeing through is one receptor. **Grade: Correspondence (measured).**

**Changing one's face is not wearing a mask.** In a longitudinal study of HIV-1, antibody activity was followed by replacement of neutralisation-sensitive virus with resistant populations; escape mutations commonly altered N-linked glycosylation and weakened both autologous and epitope-specific antibody binding (Wei et al. 2003). There the antigen itself changes under selection. A true Eigen has moved, and nothing stands in front of it.

### 3.5 The Triniteit: an answer from long ago, and one still to come

*Weefsel* §XV reads immunity twice, and both readings hold. On the body's own Spectrum it is a level of nesting, "and read alone it holds two poles, as an Octaaf does". It names them too: "The innate side is God and the adaptive side Godin", for "the one answers by what its line read long ago, the other stands ready for what has not come yet, and their union is the answer kept".

- **God: the innate side.** It reads by kind, with receptors fixed in the genome for what microbes carry. It functions on its own, and most animals have nothing else.
- **Godin: the adaptive side.** Its receptors are made fresh in each body, by cutting and joining pieces of genes, with enzymes that descend from a transposon, a stretch of DNA that once moved for its own sake (Kapitonov & Jurka 2005). It can come to read almost anything, and as a rule it starts only where the innate side has given the signal (Medzhitov, Preston-Hurlburt & Janeway 1997).
- **Their union: the answer kept.** That is the memory of §2.5.

**The Godin came last, and came twice.** The adaptive side arose some 500 million years ago in jawed fishes. Lampreys have no jaws and none of these receptors, and they build adaptive receptors of another make, from other pieces (Pancer et al. 2004; Flajnik & Kasahara 2010). Two lines reached the same pole by roads of their own.

**Neither pole is pure.** Once woken, the innate side can answer the next thing it meets more strongly too (Netea et al. 2020). It keeps something as well. **Grade: Correspondence (measured).**

### 3.6 Gewenning: the body answers what is new to it

**Gewenning** is "How used to something a Relatie is", and "a body to its food" is one of the Speelgoed's own examples (§II.2). *Weefsel* §XV says of the adaptive side that it reads what it meets against the body's own, "so the further a thing stands from that, the more strongly it answers it". Four measurements bear on that.

- **The answer follows the change.** Mice were given the same total amount of an antigen on different schedules. A dose that grew from day to day, as a multiplying germ's does, roused their T cells more than the whole amount at once or the same amount every day (Johansen et al. 2008).
- **Distance from the self counts.** Across five sets of patients with cancer, 318 in all, how far a mutated peptide stood from the body's own proteins predicted whether it drew an answer (Richman, Vonderheide & Rech 2019).
- **There are two ways of being let be.** Mice given a foreign protein became unresponsive to it at low doses and at high ones, and answered it in between (Mitchison 1964).
- **Early is not late.** Among infants at high risk who did not yet react to peanut, 13.7 per cent of those kept away from it were allergic at the age of five, against 1.9 per cent of those who ate it regularly (Du Toit et al. 2015). The advice was turned round, and in the American practices that were followed the share of small children found allergic to peanut fell from 0.79 to 0.53 per cent (Gabryszewski et al. 2025). Being kept from a thing can make it foreign.

Grossman and Paul proposed what could join these findings: a lymphocyte tunes its own Drempel to the signals that keep reaching it, so that only what stands out from them makes it cross (Grossman & Paul 1992). That is what the Speelgoed writes of every reader, whose felt part is what a look brings, by the share of it that is new, ν(π) (*Formal Structure* §II). The equation itself has not been tested here. **Grade: Correspondence (measured).**

### 3.7 Parasiet: a guest for life

A germ is not the Speelgoed's **Parasiet** merely because it is foreign, or lives on another. The word asks for a Relatie that "lives on a host through a Masker that has hardened", "while its Waarneming reads the host as a resource" (Lexicon).

Human cytomegalovirus comes close. It stays for life, it wears the Masker of §3.4, and it draws a large share of its host's attention: in people who carry it, about a tenth of the memory T cells in the blood, of both main kinds, is spent on this one virus (Sylwester et al. 2005). The Speelgoed's Parasiet takes "the host’s Aandacht" too (Lexicon). Where the host's defences hold, it is kept in check; where they fail, it can make very ill. Whether it only takes is not settled. In one study young adults who carried it answered an influenza vaccine better than those who did not (Furman et al. 2015), while seventeen studies pooled show no clear effect either way (van den Berg et al. 2019). **Grade: Correspondence (measured, partial).**

### 3.8 Tijd: no single pace

Activation, division, contraction, antibody production and memory decay have different measured paces. Daughter cells can inherit a programme, but their later rates also depend on tissue, antigen and regulation. The data do not select one immune pace that all Leden inherit, and assigning one would erase their main result. It remains **Open** (§5, item 7).

---

## 4. Where the Speelgoed Meets Resistance

**4.1 A Drempel belongs to its context.** *Constraint.* The Drempel in §2.1 is not one body-wide cutoff. It changes with receptor, pMHC lifetime, antigen dose, coreceptor, phosphatase, costimulation, developmental state and tissue. This does not weaken the Speelgoed's local reading. It enforces it: "It is always read in a specific context, never against one global standard" (§II.2). Population language such as "immunity threshold" must name what was averaged away.

**4.2 A kept answer can be lost (§IX.10).** *Open.* What a body keeps of a cleared infection is its Rouw, and it can outlast the infection by a lifetime (§2.5). But the cells that carry it live, divide and die, and measles can wipe many of them out. The Speelgoed's Rouw "holds nothing" and "is permanent" (§IX.10). At this Octaaf the carrier is mortal. Whether what it carried is then gone, or only out of this body's reach, is the question that *Cellular Octaaf* §4.4 keeps open for bacteria.

**4.3 Self is maintained by context, not named once.** *Constraint.* Self peptides are displayed continually, and lymphocyte selection, regulation and tissue safeguards shape which responses occur. Germ-line pattern recognition and damage signals also shape the state of the cells that present antigen (Matzinger 2002; Germain 2001). No single binary "self/nonself" label accounts for those pathways. A protection-or-damage outcome is conditional on the context active at the crossing.

**4.4 More affinity need not mean one stronger outcome.** *Constraint.* The Speelgoed separates a relation's shared Trouw from the crossings that move it. At T-cell scale, the closest pair quantity, affinity, cannot stand for activation by itself. Antigen dose, presentation and feedback can reverse which ligand produces the largest response (Lever et al. 2016). The pair number remains useful only while the other inputs stay explicit.

**4.5 Memory can preserve harm.** *Open.* Long-lived records usually support faster protection, but prior influenza responses can bias recall, and autoreactive memory can carry disease. The protective pole of memory does not erase the destructive pole, and the destructive pole is not for ever either: in the first small groups of patients it could be cleared and the reading begun again (§3.2).

**4.6 Vervorming is not mutation by itself.** *Constraint.* Vervorming is the distortion of an Echo. Somatic hypermutation changes the receptor Eigen carried by descendants; selection then acts on the varied Eigens. The Vervorming of this Octaaf is the loose reading of every receptor (§2.4), and not the mutation that makes new readers.

**4.7 A copied lineage is not yet a Vol overflow.** *Open.* Clonal descendants satisfy the outward shape of Start, new Solos bound to what bore them, but the experiment does not identify a Speelgoed Vol pole or the relational excess that crosses it. The phenotypic correspondence remains, and the formal Start substitution does not.

---

## 5. Open Problems

1. **What decides what is kept?** A virus met in childhood can be answered nearly ninety years later, and one fever can empty much of the store (§2.5). Which of its endings does a body carry for life, and does it lose the Rouw or only the cells that held it?
2. **Where is the system Drempel?** When each cell has its own threshold and the population is heterogeneous, which aggregate can responsibly be read as the Drempel of the repertoire?
3. **When does Zelf become too strong?** Regulatory T cells prevent autoimmunity, but can limit useful anti-pathogen or anti-tumour responses. Where is the boundary between protection from the immune system and protection from the disease?
4. **Why are some memories so much longer?** Antibody persistence differs sharply by antigen and compartment. Which combination of plasma-cell niche, re-exposure and germinal-centre history sets the retention pace?
5. **When does prior depth help?** Back-boosting can broaden protection within an antigenic lineage, yet immune history can also constrain a new response. What determines which pole dominates?
6. **What kind of Start is clonal expansion?** Cell division is clear, but where is the relational overflow past Vol, and which part of a new immune lineage inherits the parent relation before it starts again with its tissue and context?
7. **Can the immune repertoire inherit one Tijd?** A clone passes state to descendants at one pace, tissues exchange them at another, and a whole organism ages at another still. How many nested immunological times remain bound in one Relatie?
8. **A Masker without intent.** The Lexicon's Masker is "created and chosen", and no virus planned its look-alike (§3.4). Selection kept the copies that worked. Is being kept a way of being chosen?
9. **A bond that holds better for being pulled.** If a T cell's bond is strengthened by the tug of the cell around it and not by the two molecules alone (§3.1), whose Trouw is being read? And what does a reader learn by pulling?

---

## 6. Closing

The immune system is not one detector. It is a crowd of rare readers, each waiting for the one thing that will stay in its hands long enough. A reader that crosses becomes many, and the many change, compete, dwindle, and leave some of their kind behind for the next time.

It answers what is new to it, by how far that stands from what it knows and by how fast it comes. It can get used to almost anything it meets early and often. It can turn against its own body, and it can be led back. It can know for a lifetime what it once fought, and one childhood fever can make it forget. Its oldest side answers at once, from what its line learned long ago. Its youngest side stands open to what has never been. What they make together is an answer kept.

It asks the same of everything it touches. Do you stay? Are you new? Are you who you say you are?

That is the *how*. The *why* is for the Speelgoed to say.

---

## Revision Note

On 1 December 2026 this Octaaf was created as the first immunological Instantie. It is grounded in receptor proofreading, costimulation, clonal expansion, germinal-centre selection, regulatory tolerance and adaptive memory. It does not assign a Parasiet, Triniteit or single Tijd merely because immunology offers biological parasites, three-part interactions or many measured timescales.

Later that day a Speelgoed-conformance pass narrowed the mappings. Somatic hypermutation is kept as a changed descendant Eigen, not assigned to Vervorming; the activation gate leaves Marge Open; live recallable memory is read as Diepte rather than permanent Rouw; and Start, Zelf and Masker are limited to the structures the cited evidence can actually support.

On 26 December 2026 this entry was reviewed and widened. The *Weefsel* now names the two sides of immunity, so the Triniteit is assigned: the innate side, the adaptive side, and the answer they keep (§3.5). Terms left Open on 1 December have found measurements. The Marge is read in the hysteresis of a lymphoid cell's switch (§2.2), Vervorming in the loose reading of every receptor (§2.4), Rouw in what a body keeps of an infection that is over (§2.5), Masker in a virus's copy of the body's own MHC (§3.4), Gewenning in tolerance (§3.6), and Parasiet, in part, in a virus that stays for life (§3.7). Trouw, Tijd and the Vol pole of Start stay Open. Light-controlled receptors now test the Drempel of §2.1 directly, and the renewal of a self-attacking repertoire joins the Zelf (§3.2). The former §3.5 is now §3.5, §3.7 and §3.8. The co-author list of Tas et al. (2016) was corrected. Thirty-two references were added.

---

## References

Ahmed, R., & Gray, D. (1996). Immunological memory and protective immunity: Understanding their relation. *Science*, 272(5258), 54-60. [doi:10.1126/science.272.5258.54](https://doi.org/10.1126/science.272.5258.54)

Altan-Bonnet, G., & Germain, R. N. (2005). Modeling T cell antigen discrimination based on feedback control of digital ERK responses. *PLoS Biology*, 3(11), e356. [doi:10.1371/journal.pbio.0030356](https://doi.org/10.1371/journal.pbio.0030356)

Amanna, I. J., Carlson, N. E., & Slifka, M. K. (2007). Duration of humoral immunity to common viral and vaccine antigens. *New England Journal of Medicine*, 357(19), 1903-1915. [doi:10.1056/NEJMoa066092](https://doi.org/10.1056/NEJMoa066092)

Arase, H., Mocarski, E. S., Campbell, A. E., Hill, A. B., & Lanier, L. L. (2002). Direct recognition of cytomegalovirus by activating and inhibitory NK cell receptors. *Science*, 296(5571), 1323-1326. [doi:10.1126/science.1070884](https://doi.org/10.1126/science.1070884)

Bennett, C. L., Christie, J., Ramsdell, F., Brunkow, M. E., Ferguson, P. J., Whitesell, L., Kelly, T. E., Saulsbury, F. T., Chance, P. F., & Ochs, H. D. (2001). The immune dysregulation, polyendocrinopathy, enteropathy, X-linked syndrome (IPEX) is caused by mutations of FOXP3. *Nature Genetics*, 27(1), 20-21. [doi:10.1038/83713](https://doi.org/10.1038/83713)

Bjornevik, K., et al. (2022). Longitudinal analysis reveals high prevalence of Epstein-Barr virus associated with multiple sclerosis. *Science*, 375(6578), 296-301. [doi:10.1126/science.abj8222](https://doi.org/10.1126/science.abj8222)

Brunkow, M. E., et al. (2001). Disruption of a new forkhead/winged-helix protein, scurfin, results in the fatal lymphoproliferative disorder of the scurfy mouse. *Nature Genetics*, 27(1), 68-73. [doi:10.1038/83784](https://doi.org/10.1038/83784)

Burnet, F. M. (1959). *The clonal selection theory of acquired immunity*. Cambridge University Press and Vanderbilt University Press.

Chapman, T. L., Heikema, A. P., & Bjorkman, P. J. (1999). The inhibitory receptor LIR-1 uses a common binding interaction to recognize class I MHC molecules and the viral homolog UL18. *Immunity*, 11(5), 603-613. [doi:10.1016/S1074-7613(00)80135-1](https://doi.org/10.1016/S1074-7613%2800%2980135-1)

Chen, L., & Flies, D. B. (2013). Molecular mechanisms of T cell co-stimulation and co-inhibition. *Nature Reviews Immunology*, 13(4), 227-242. [doi:10.1038/nri3405](https://doi.org/10.1038/nri3405)

Das, J., Ho, M., Zikherman, J., Govern, C., Yang, M., Weiss, A., Chakraborty, A. K., & Roose, J. P. (2009). Digital signaling and hysteresis characterize Ras activation in lymphoid cells. *Cell*, 136(2), 337-351. [doi:10.1016/j.cell.2008.11.051](https://doi.org/10.1016/j.cell.2008.11.051)

Du Toit, G., et al. (2015). Randomized trial of peanut consumption in infants at risk for peanut allergy. *New England Journal of Medicine*, 372(9), 803-813. [doi:10.1056/NEJMoa1414850](https://doi.org/10.1056/NEJMoa1414850)

Farber, D. L., Yudanin, N. A., & Restifo, N. P. (2014). Human memory T cells: Generation, compartmentalization and homeostasis. *Nature Reviews Immunology*, 14(1), 24-35. [doi:10.1038/nri3567](https://doi.org/10.1038/nri3567)

Feinerman, O., Veiga, J., Dorfman, J. R., Germain, R. N., & Altan-Bonnet, G. (2008). Variability and robustness in T cell activation from regulated heterogeneity in protein levels. *Science*, 321(5892), 1081-1084. [doi:10.1126/science.1158013](https://doi.org/10.1126/science.1158013)

Flajnik, M. F., & Kasahara, M. (2010). Origin and evolution of the adaptive immune system: Genetic events and selective pressures. *Nature Reviews Genetics*, 11(1), 47-59. [doi:10.1038/nrg2703](https://doi.org/10.1038/nrg2703)

Fontenot, J. D., Gavin, M. A., & Rudensky, A. Y. (2003). Foxp3 programs the development and function of CD4+CD25+ regulatory T cells. *Nature Immunology*, 4(4), 330-336. [doi:10.1038/ni904](https://doi.org/10.1038/ni904)

Fonville, J. M., Wilks, S. H., James, S. L., Fox, A., Ventresca, M., Aban, M., Xue, L., Jones, T. C., Le, N. M. H., Pham, Q. T., et al. (2014). Antibody landscapes after influenza virus infection or vaccination. *Science*, 346(6212), 996-1000. [doi:10.1126/science.1256427](https://doi.org/10.1126/science.1256427)

Furman, D., et al. (2015). Cytomegalovirus infection enhances the immune response to influenza. *Science Translational Medicine*, 7(281), 281ra43. [doi:10.1126/scitranslmed.aaa2293](https://doi.org/10.1126/scitranslmed.aaa2293)

Gabryszewski, S. J., Dudley, J., Faerber, J. A., Grundmeier, R. W., Fiks, A. G., Spergel, J. M., & Hill, D. A. (2025). Guidelines for early food introduction and patterns of food allergy. *Pediatrics*, 156(5), e2024070516. [doi:10.1542/peds.2024-070516](https://doi.org/10.1542/peds.2024-070516)

Germain, R. N. (2001). The art of the probable: System control in the adaptive immune system. *Science*, 293(5528), 240-245. [doi:10.1126/science.1062946](https://doi.org/10.1126/science.1062946)

Grossman, Z., & Paul, W. E. (1992). Adaptive cellular interactions in the immune system: The tunable activation threshold and the significance of subthreshold responses. *Proceedings of the National Academy of Sciences*, 89(21), 10365-10369. [doi:10.1073/pnas.89.21.10365](https://doi.org/10.1073/pnas.89.21.10365)

Hammarlund, E., Lewis, M. W., Hansen, S. G., Strelow, L. I., Nelson, J. A., Sexton, G. J., Hanifin, J. M., & Slifka, M. K. (2003). Duration of antiviral immunity after smallpox vaccination. *Nature Medicine*, 9(9), 1131-1137. [doi:10.1038/nm917](https://doi.org/10.1038/nm917)

Hansen, T. H., & Bouvier, M. (2009). MHC class I antigen presentation: Learning from viral evasion strategies. *Nature Reviews Immunology*, 9(7), 503-513. [doi:10.1038/nri2575](https://doi.org/10.1038/nri2575)

Harding, F. A., McArthur, J. G., Gross, J. A., Raulet, D. H., & Allison, J. P. (1992). CD28-mediated signalling co-stimulates murine T cells and prevents induction of anergy in T-cell clones. *Nature*, 356(6370), 607-609. [doi:10.1038/356607a0](https://doi.org/10.1038/356607a0)

Hogquist, K. A., Baldwin, T. A., & Jameson, S. C. (2005). Central tolerance: Learning self-control in the thymus. *Nature Reviews Immunology*, 5(10), 772-782. [doi:10.1038/nri1707](https://doi.org/10.1038/nri1707)

Huang, J., et al. (2013). A single peptide-major histocompatibility complex ligand triggers digital cytokine secretion in CD4+ T cells. *Immunity*, 39(5), 846-857. [doi:10.1016/j.immuni.2013.08.036](https://doi.org/10.1016/j.immuni.2013.08.036)

Jenkins, M. K., & Moon, J. J. (2012). The role of naive T cell precursor frequency and recruitment in dictating immune response magnitude. *The Journal of Immunology*, 188(9), 4135-4140. [doi:10.4049/jimmunol.1102661](https://doi.org/10.4049/jimmunol.1102661)

Johansen, P., et al. (2008). Antigen kinetics determines immune reactivity. *Proceedings of the National Academy of Sciences*, 105(13), 5189-5194. [doi:10.1073/pnas.0706296105](https://doi.org/10.1073/pnas.0706296105)

Josefowicz, S. Z., Lu, L.-F., & Rudensky, A. Y. (2012). Regulatory T cells: Mechanisms of differentiation and function. *Annual Review of Immunology*, 30, 531-564. [doi:10.1146/annurev.immunol.25.022106.141623](https://doi.org/10.1146/annurev.immunol.25.022106.141623)

Kaech, S. M., & Ahmed, R. (2001). Memory CD8+ T cell differentiation: Initial antigen encounter triggers a developmental program in naive cells. *Nature Immunology*, 2(5), 415-422. [doi:10.1038/87720](https://doi.org/10.1038/87720)

Kapitonov, V. V., & Jurka, J. (2005). RAG1 core and V(D)J recombination signal sequences were derived from *Transib* transposons. *PLoS Biology*, 3(6), e181. [doi:10.1371/journal.pbio.0030181](https://doi.org/10.1371/journal.pbio.0030181)

Lanz, T. V., et al. (2022). Clonally expanded B cells in multiple sclerosis bind EBV EBNA1 and GlialCAM. *Nature*, 603(7900), 321-327. [doi:10.1038/s41586-022-04432-7](https://doi.org/10.1038/s41586-022-04432-7)

Lessler, J., Riley, S., Read, J. M., Wang, S., Zhu, H., Smith, G. J. D., Guan, Y., Jiang, C. Q., & Cummings, D. A. T. (2012). Evidence for antigenic seniority in influenza A (H3N2) antibody responses in southern China. *PLoS Pathogens*, 8(7), e1002802. [doi:10.1371/journal.ppat.1002802](https://doi.org/10.1371/journal.ppat.1002802)

Lever, M., Lim, H.-S., Kruger, P., Nguyen, J., Trendel, N., Abu-Shah, E., Maini, P. K., van der Merwe, P. A., & Dushek, O. (2016). Architecture of a minimal signaling pathway explains the T-cell response to a 1 million-fold variation in antigen affinity and dose. *Proceedings of the National Academy of Sciences*, 113(43), E6630-E6638. [doi:10.1073/pnas.1608820113](https://doi.org/10.1073/pnas.1608820113)

Limozin, L., Bridge, M., Bongrand, P., Dushek, O., van der Merwe, P. A., & Robert, P. (2019). TCR–pMHC kinetics under force in a cell-free system show no intrinsic catch bond, but a minimal encounter duration before binding. *Proceedings of the National Academy of Sciences*, 116(34), 16943-16948. [doi:10.1073/pnas.1902141116](https://doi.org/10.1073/pnas.1902141116)

Liu, B., Chen, W., Evavold, B. D., & Zhu, C. (2014). Accumulation of dynamic catch bonds between TCR and agonist peptide-MHC triggers T cell signaling. *Cell*, 157(2), 357-368. [doi:10.1016/j.cell.2014.02.053](https://doi.org/10.1016/j.cell.2014.02.053)

Mackensen, A., et al. (2022). Anti-CD19 CAR T cell therapy for refractory systemic lupus erythematosus. *Nature Medicine*, 28(10), 2124-2132. [doi:10.1038/s41591-022-02017-5](https://doi.org/10.1038/s41591-022-02017-5)

Maruyama, M., Lam, K.-P., & Rajewsky, K. (2000). Memory B-cell persistence is independent of persisting immunizing antigen. *Nature*, 407(6804), 636-642. [doi:10.1038/35036600](https://doi.org/10.1038/35036600)

Matzinger, P. (2002). The danger model: A renewed sense of self. *Science*, 296(5566), 301-305. [doi:10.1126/science.1071059](https://doi.org/10.1126/science.1071059)

McKeithan, T. W. (1995). Kinetic proofreading in T-cell receptor signal transduction. *Proceedings of the National Academy of Sciences*, 92(11), 5042-5046. [doi:10.1073/pnas.92.11.5042](https://doi.org/10.1073/pnas.92.11.5042)

Medzhitov, R., Preston-Hurlburt, P., & Janeway, C. A. (1997). A human homologue of the *Drosophila* Toll protein signals activation of adaptive immunity. *Nature*, 388(6640), 394-397. [doi:10.1038/41131](https://doi.org/10.1038/41131)

Mesin, L., Ersching, J., & Victora, G. D. (2016). Germinal center B cell dynamics. *Immunity*, 45(3), 471-482. [doi:10.1016/j.immuni.2016.09.001](https://doi.org/10.1016/j.immuni.2016.09.001)

Mina, M. J., et al. (2019). Measles virus infection diminishes preexisting antibodies that offer protection from other pathogens. *Science*, 366(6465), 599-606. [doi:10.1126/science.aay6485](https://doi.org/10.1126/science.aay6485)

Mitchison, N. A. (1964). Induction of immunological paralysis in two zones of dosage. *Proceedings of the Royal Society of London. Series B. Biological Sciences*, 161(983), 275-292. [doi:10.1098/rspb.1964.0093](https://doi.org/10.1098/rspb.1964.0093)

Müller, F., et al. (2024). CD19 CAR T-cell therapy in autoimmune disease: A case series with follow-up. *New England Journal of Medicine*, 390(8), 687-700. [doi:10.1056/NEJMoa2308917](https://doi.org/10.1056/NEJMoa2308917)

Müller, F., et al. (2026). CD19 CAR-T cells for treatment-refractory autoimmune diseases: The phase 1/2 CASTLE basket trial. *Nature Medicine*, 32(3), 1142-1151. [doi:10.1038/s41591-025-04185-6](https://doi.org/10.1038/s41591-025-04185-6)

Netea, M. G., et al. (2020). Defining trained immunity and its role in health and disease. *Nature Reviews Immunology*, 20(6), 375-388. [doi:10.1038/s41577-020-0285-6](https://doi.org/10.1038/s41577-020-0285-6)

Pancer, Z., Amemiya, C. T., Ehrhardt, G. R. A., Ceitlin, J., Gartland, G. L., & Cooper, M. D. (2004). Somatic diversification of variable lymphocyte receptors in the agnathan sea lamprey. *Nature*, 430(6996), 174-180. [doi:10.1038/nature02740](https://doi.org/10.1038/nature02740)

Richman, L. P., Vonderheide, R. H., & Rech, A. J. (2019). Neoantigen dissimilarity to the self-proteome predicts immunogenicity and response to immune checkpoint blockade. *Cell Systems*, 9(4), 375-382. [doi:10.1016/j.cels.2019.08.009](https://doi.org/10.1016/j.cels.2019.08.009)

Sakaguchi, S., Sakaguchi, N., Asano, M., Itoh, M., & Toda, M. (1995). Immunologic self-tolerance maintained by activated T cells expressing IL-2 receptor α-chains (CD25). Breakdown of a single mechanism of self-tolerance causes various autoimmune diseases. *The Journal of Immunology*, 155(3), 1151-1164. [doi:10.4049/jimmunol.155.3.1151](https://doi.org/10.4049/jimmunol.155.3.1151)

Sallusto, F., Lenig, D., Förster, R., Lipp, M., & Lanzavecchia, A. (1999). Two subsets of memory T lymphocytes with distinct homing potentials and effector functions. *Nature*, 401(6754), 708-712. [doi:10.1038/44385](https://doi.org/10.1038/44385)

Starr, T. K., Jameson, S. C., & Hogquist, K. A. (2003). Positive and negative selection of T cells. *Annual Review of Immunology*, 21, 139-176. [doi:10.1146/annurev.immunol.21.120601.141107](https://doi.org/10.1146/annurev.immunol.21.120601.141107)

Sylwester, A. W., et al. (2005). Broadly targeted human cytomegalovirus-specific CD4+ and CD8+ T cells dominate the memory compartments of exposed subjects. *Journal of Experimental Medicine*, 202(5), 673-685. [doi:10.1084/jem.20050882](https://doi.org/10.1084/jem.20050882)

Tas, J. M. J., Mesin, L., Pasqual, G., Targ, S., Jacobsen, J. T., Mano, Y. M., Chen, C. S., Weill, J.-C., Reynaud, C.-A., Browne, E. P., Meyer-Hermann, M., & Victora, G. D. (2016). Visualizing antibody affinity maturation in germinal centers. *Science*, 351(6277), 1048-1054. [doi:10.1126/science.aad3439](https://doi.org/10.1126/science.aad3439)

Tischer, D. K., & Weiner, O. D. (2019). Light-based tuning of ligand half-life supports kinetic proofreading model of T cell signaling. *eLife*, 8, e42498. [doi:10.7554/eLife.42498](https://doi.org/10.7554/eLife.42498)

van den Berg, S. P. H., Warmink, K., Borghans, J. A. M., Knol, M. J., & van Baarle, D. (2019). Effect of latent cytomegalovirus infection on the antibody response to influenza vaccination: A systematic review and meta-analysis. *Medical Microbiology and Immunology*, 208(3-4), 305-321. [doi:10.1007/s00430-019-00602-z](https://doi.org/10.1007/s00430-019-00602-z)

Victora, G. D., & Nussenzweig, M. C. (2012). Germinal centers. *Annual Review of Immunology*, 30, 429-457. [doi:10.1146/annurev-immunol-020711-075032](https://doi.org/10.1146/annurev-immunol-020711-075032)

Vignali, D. A. A., Collison, L. W., & Workman, C. J. (2008). How regulatory T cells work. *Nature Reviews Immunology*, 8(7), 523-532. [doi:10.1038/nri2343](https://doi.org/10.1038/nri2343)

Wei, X., Decker, J. M., Wang, S., Hui, H., Kappes, J. C., Wu, X., Salazar-Gonzalez, J. F., Salazar, M. G., Kilby, J. M., Saag, M. S., Komarova, N. L., Nowak, M. A., Hahn, B. H., Kwong, P. D., & Shaw, G. M. (2003). Antibody neutralization and escape by HIV-1. *Nature*, 422(6929), 307-312. [doi:10.1038/nature01470](https://doi.org/10.1038/nature01470)

---

Wooldridge, L., et al. (2012). A single autoimmune T cell receptor recognizes more than a million different peptides. *Journal of Biological Chemistry*, 287(2), 1168-1177. [doi:10.1074/jbc.M111.289488](https://doi.org/10.1074/jbc.M111.289488)

Yousefi, O. S., et al. (2019). Optogenetic control shows that kinetic proofreading regulates the activity of the T cell receptor. *eLife*, 8, e42475. [doi:10.7554/eLife.42475](https://doi.org/10.7554/eLife.42475)

Yu, X., et al. (2008). Neutralizing antibodies derived from the B cells of 1918 influenza pandemic survivors. *Nature*, 455(7212), 532-536. [doi:10.1038/nature07231](https://doi.org/10.1038/nature07231)
